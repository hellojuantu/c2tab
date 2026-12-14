import type {Category, Group, Site} from '../types/site'
import {type Field, type Fields, type Input, choice, fields, index, invalid, list, text} from './bookmark-input.ts'
import {
    addCategory,
    addGroup,
    addSite,
    createSiteIdAllocator,
    deleteCategory,
    deleteGroup,
    updateCategory,
    updateGroup,
    updateSite
} from './site-tree.ts'

const revision = text(512)
const categoryName = text(128)
const groupName = text(128)
const destination = {categoryName, groupName}
const details = {title: text(512), url: text(8192)}
const group = {category: index, group: index}
const groupPosition = fields(group)
const bookmark = fields({...group, site: index})
const batch = {minItems: 1, maxItems: 500}
const positions = list(bookmark, batch)
const order = list(index, {minItems: 1, uniqueItems: true})
const changes = fields({...details, tags: list(text(512)), favicon: text(8192, 0)}, 'patch')

function query<F extends Fields>(name: string, description: string, shape: F, run: (catalog: Category[], input: Input<F>) => object) {
    const input = fields(shape)
    return {
        name,
        description,
        inputSchema: input.schema,
        annotations: {readOnlyHint: true},
        read(value: unknown) {
            const args = input.read(value)
            return {kind: 'query' as const, run: (catalog: Category[]) => run(catalog, args)}
        },
    }
}

function edit<F extends Fields>(
    name: string,
    description: string,
    shape: F,
    apply: (catalog: Category[], input: Input<F>) => void,
    annotations: {consequentialHint?: true} = {}
) {
    const input = fields({...shape, revision})
    return {
        name,
        description,
        inputSchema: input.schema,
        annotations,
        read(value: unknown) {
            const args = input.read(value)
            return {kind: 'edit' as const, revision: args.revision, apply: (catalog: Category[]) => apply(catalog, args)}
        },
    }
}

function search(catalog: Category[], input: {query: string}) {
    const term = input.query.toLowerCase()
    const matches = []
    for (const [ci, category] of catalog.entries()) {
        for (const [gi, group] of category.groupList.entries()) {
            for (const [si, site] of group.siteList.entries()) {
                const labels = [category.name, category.enName, group.name, group.enName, site.name, site.enName, site.url, ...site.tags ?? []]
                if (labels.some(label => label?.toLowerCase().includes(term))) {
                    matches.push({position: {category: ci, group: gi, site: si}, site})
                }
            }
        }
    }

    return {matches}
}

type Named = Pick<Category, 'name' | 'enName'>

function namedIndex(records: Named[], name: string) {
    let found = -1
    for (const [index, record] of records.entries()) {
        if (record.name !== name && record.enName !== name) {
            continue
        }

        if (found !== -1) {
            invalid('The destination name is ambiguous. Use a unique category and group name.')
        }

        found = index
    }

    return found
}

function requireAvailable(records: Named[], name: string, current?: Named) {
    const found = namedIndex(records, name)
    if (found !== -1 && records[found] !== current) {
        invalid('That name is already in use at this level.')
    }
}

function ensureGroup(catalog: Category[], input: Input<typeof destination>, newId: () => number) {
    let category = namedIndex(catalog, input.categoryName)
    if (category === -1) {
        category = catalog.length
        addCategory(catalog, {id: newId(), name: input.categoryName, groupList: []})
    }

    const groups = catalog[category].groupList
    let group = namedIndex(groups, input.groupName)
    if (group === -1) {
        group = groups.length
        addGroup(catalog, category, {id: newId(), name: input.groupName, siteList: []})
    }

    return {category, group, siteList: groups[group].siteList}
}

function checkAddress(value: string) {
    const url = new URL(value, 'https://c2tab.invalid/')
    if (url.username || url.password) {
        invalid('Use a URL without credentials.')
    }
}

function append(catalog: Category[], input: Input<typeof destination>, bookmarks: Input<typeof details>[]) {
    const newId = createSiteIdAllocator(catalog)
    const target = ensureGroup(catalog, input, newId)
    for (const {title, url} of bookmarks) {
        if (addSite(catalog, target.category, target.group, {id: newId(), name: title, url})) {
            invalid('Enter a valid HTTP or HTTPS bookmark URL.')
        }

        checkAddress(target.siteList[target.siteList.length - 1].url)
    }
}

function entry<T>(records: T[], index: number): T {
    return records[index] ?? invalid('The position does not exist. Read the catalog again.')
}

function groupAt(catalog: Category[], pos: Input<typeof group>) {
    return entry(entry(catalog, pos.category).groupList, pos.group)
}

function takeBookmarks(catalog: Category[], selected: ReturnType<typeof positions.read>) {
    const sites = new Set<Site>()
    const sources = new Set<Group>()
    for (const pos of selected) {
        const source = groupAt(catalog, pos)
        const site = entry(source.siteList, pos.site)
        if (sites.has(site)) {
            invalid('A bookmark was selected more than once.')
        }

        sites.add(site)
        sources.add(source)
    }

    for (const source of sources) {
        source.siteList = source.siteList.filter(site => !sites.has(site))
    }

    return [...sites]
}

function prioritize<T>(records: T[], order: number[]) {
    const selected = new Set(order)
    const first = order.map(index => entry(records, index))
    const remaining = records.filter((_, index) => !selected.has(index))
    first.concat(remaining).forEach((record, index) => {
        records[index] = record
    })
}

type Edit = (catalog: Category[]) => void

function operation<T>(input: Field<T>, apply: (catalog: Category[], input: T) => void): Field<Edit> {
    return {
        schema: input.schema,
        read(value) {
            const args = input.read(value)
            return catalog => apply(catalog, args)
        },
    }
}

const change = choice({
    append: operation(fields({...destination, bookmarks: list(fields(details), batch)}), (catalog, input) => {
        append(catalog, input, input.bookmarks)
    }),
    update: operation(fields({position: bookmark, changes}), (catalog, {position, changes}) => {
        const site = entry(groupAt(catalog, position).siteList, position.site)
        const {title, ...patch} = changes
        const update = title === undefined ? patch : {...patch, name: title}
        const error = updateSite(catalog, position.category, position.group, position.site, update)
        if (error) {
            invalid(`The bookmark ${error} is invalid.`)
        }

        if (patch.url !== undefined) {
            checkAddress(site.url)
        }

        if (patch.favicon) {
            checkAddress(patch.favicon)
        }
    }),
    create: operation(fields({parent: list(index, {maxItems: 1}), name: text(128)}), (catalog, {parent, name}) => {
        if (!parent.length) {
            requireAvailable(catalog, name)
            addCategory(catalog, {name, groupList: []})
            return
        }

        const [category] = parent
        requireAvailable(entry(catalog, category).groupList, name)
        addGroup(catalog, category, {name, siteList: []})
    }),
    rename: operation(fields({path: list(index, {minItems: 1, maxItems: 2}), name: text(128)}), (catalog, {path, name}) => {
        const [category, group] = path
        const current = entry(catalog, category)
        if (group === undefined) {
            requireAvailable(catalog, name, current)
            updateCategory(catalog, category, {name})
            return
        }

        requireAvailable(current.groupList, name, entry(current.groupList, group))
        updateGroup(catalog, category, group, {name})
    }),
    move: operation(fields({position: groupPosition, targetCategory: index}), (catalog, {position, targetCategory}) => {
        const source = groupAt(catalog, position)
        const target = entry(catalog, targetCategory).groupList
        if (targetCategory !== position.category) {
            requireAvailable(target, source.name)
            if (source.enName) {
                requireAvailable(target, source.enName)
            }
        }

        deleteGroup(catalog, position.category, position.group)
        target.push(source)
    }),
    reorder: operation(fields({parent: list(index, {maxItems: 2}), order}), (catalog, {parent, order}) => {
        const [category, group] = parent
        if (category === undefined) {
            prioritize(catalog, order)
        } else if (group === undefined) {
            prioritize(entry(catalog, category).groupList, order)
        } else {
            prioritize(groupAt(catalog, {category, group}).siteList, order)
        }
    }),
})

const target = choice({
    category: operation(index, (catalog, category) => {
        entry(catalog, category)
        deleteCategory(catalog, category)
    }),
    group: operation(groupPosition, (catalog, position) => {
        groupAt(catalog, position)
        deleteGroup(catalog, position.category, position.group)
    }),
})

const destructive = {consequentialHint: true} as const

export const bookmarkTools = [
    query('list_bookmarks', 'Read the complete catalog and revision, including default bookmarks before the first edit.', {}, catalog => ({catalog})),
    query('search_bookmarks', 'Find titles, URLs, tags, categories and groups. Returns zero-based positions and the current revision.', {query: text(512)}, search),
    edit('add_bookmark', 'Append a bookmark. Create missing categories and groups. Read the latest revision first.', {...destination, ...details}, (catalog, input) => {
        append(catalog, input, [input])
    }),
    edit('organize_bookmarks', 'Move bookmarks in the supplied order to the end of a named group. Use zero-based positions in the current revision.', {...destination, positions}, (catalog, input) => {
        const newId = createSiteIdAllocator(catalog)
        const sites = takeBookmarks(catalog, input.positions)
        ensureGroup(catalog, input, newId).siteList.push(...sites)
    }),
    edit('edit_catalog', 'Choose one change: append a batch, update a bookmark, create or rename a folder, move a group, or reorder children. Paths use [] for the root, [category] or [category, group]. Indices start at zero. Reorder puts listed indices first.', {change}, (catalog, {change}) => {
        change(catalog)
    }),
    edit('delete_bookmarks', 'Delete selected bookmarks only after the user confirms their titles and URLs. Keep the folders.', {positions}, (catalog, {positions}) => {
        takeBookmarks(catalog, positions)
    }, destructive),
    edit('delete_folder', 'Delete a single category or group with all its contents only after the user confirms the folder and every affected title and URL.', {target}, (catalog, {target}) => {
        target(catalog)
    }, destructive),
]

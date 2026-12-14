import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

import {bookmarkTools} from '../src/domain/bookmark-tools.ts'
import {copyBuiltInCatalog} from '../src/domain/preset.ts'

const guide = readFileSync(new URL('../public/agent-integrations/setup.md', import.meta.url), 'utf8')

test('the published setup guide lists each registered tool and its required fields', () => {
    const rows = [...guide.matchAll(/^\| `(\w+)` \| ([^|]+) \|/gm)]
    const documented = new Map(rows.map(([, name, input]) => [name, [...input.matchAll(/`(\w+)`/g)].map(match => match[1]).sort()]))
    const registered = new Map(bookmarkTools.map(tool => [tool.name, [...tool.inputSchema.required].sort()]))
    assert.equal(rows.length, bookmarkTools.length)
    assert.deepEqual(documented, registered)
})

test('the guide demonstrates every edit with a valid change to the starter catalog', () => {
    const edit = bookmarkTools.find(tool => tool.name === 'edit_catalog')
    const changes = [...guide.matchAll(/^\| `(\{.*?\})` \|/gm)].map(match => JSON.parse(match[1]))
    const expected = edit.inputSchema.properties.change.oneOf.flatMap(option => option.required)
    assert.deepEqual(changes.flatMap(Object.keys).sort(), expected.sort())
    for (const change of changes) {
        const catalog = copyBuiltInCatalog()
        const command = edit.read({revision: 'sample', change})
        command.apply(catalog)
        assert.notDeepEqual(catalog, copyBuiltInCatalog())
    }
})

test('only deletion tools are consequential and only queries are read-only', () => {
    const annotated = key => bookmarkTools.filter(tool => tool.annotations[key]).map(tool => tool.name).sort()
    assert.deepEqual(annotated('consequentialHint'), ['delete_bookmarks', 'delete_folder'])
    assert.deepEqual(annotated('readOnlyHint'), ['list_bookmarks', 'search_bookmarks'])
})

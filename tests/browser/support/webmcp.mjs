import {expect} from '@playwright/test'

export async function expectBookmarkTools(page) {
    await expect.poll(() => page.evaluate(async () => (await document.modelContext?.getTools())?.map(tool => tool.name).sort())).toEqual([
        'add_bookmark', 'add_bookmarks', 'add_category', 'add_group', 'delete_bookmarks', 'delete_category', 'delete_group',
        'list_bookmarks', 'move_group', 'organize_bookmarks', 'rename_category', 'rename_group', 'reorder_bookmarks',
        'reorder_categories', 'reorder_groups', 'search_bookmarks', 'update_bookmark',
    ])
}

export async function callBookmarkTool(page, name, input = {}) {
    return page.evaluate(async ({name, input}) => {
        const context = document.modelContext
        const tool = (await context.getTools()).find(tool => tool.name === name)
        return JSON.parse(await context.executeTool(tool, input))
    }, {name, input})
}

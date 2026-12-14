import {expect} from '@playwright/test'

export async function expectBookmarkTools(page) {
    await expect.poll(() => page.evaluate(async () => (await document.modelContext?.getTools())?.map(tool => tool.name).sort())).toEqual([
        'add_bookmark', 'delete_bookmarks', 'delete_folder', 'edit_catalog', 'list_bookmarks', 'organize_bookmarks', 'search_bookmarks',
    ])
}

export async function callBookmarkTool(page, name, input = {}) {
    return page.evaluate(async ({name, input}) => {
        const context = document.modelContext
        const tool = (await context.getTools()).find(tool => tool.name === name)
        return JSON.parse(await context.executeTool(tool, input))
    }, {name, input})
}

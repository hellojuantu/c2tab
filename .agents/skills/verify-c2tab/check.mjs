#!/usr/bin/env node
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir, mkdtemp, readFile, readdir, writeFile} from 'node:fs/promises'
import {join, resolve} from 'node:path'
import {chromium, expect} from '@playwright/test'

import {callBookmarkTool, expectBookmarkTools} from '../../../tests/browser/support/webmcp.mjs'
import {startStaticSite} from '../../../tests/support/http-server.mjs'

const root = resolve(import.meta.dirname, '../../..')
const guides = join(import.meta.dirname, 'features')
const tests = join(root, 'tests/browser')
const dist = join(root, 'dist')
const [command, ...requested] = process.argv.slice(2)

async function featureMap() {
    const index = await readFile(join(guides, 'README.md'), 'utf8')
    const features = new Map()
    const covered = new Set()
    for (const [, id] of index.matchAll(/\]\(([a-z-]+)\.md\)/g)) {
        const guide = await readFile(join(guides, id + '.md'), 'utf8')
        const specs = [...guide.matchAll(/`([\w-]+\.spec\.mjs)`/g)].map(match => match[1])
        assert.ok(specs.length && !features.has(id), `Missing suites or repeated feature: ${id}`)
        features.set(id, specs)
        specs.forEach(spec => covered.add(spec))
    }

    const files = await readdir(tests)
    assert.deepEqual(covered, new Set(files.filter(file => file.endsWith('.spec.mjs'))), 'Update the verification map for added or removed specs')
    return features
}

async function capture(page, directory, name) {
    await page.screenshot({path: join(directory, name + '.png'), fullPage: true})
    const tree = await page.locator('body').ariaSnapshot()
    await writeFile(join(directory, name + '.yml'), tree)
}

async function proof(page, directory) {
    const url = 'https://example.org/c2tab-proof'
    const launcher = page.getByRole('search').getByRole('combobox', {name: 'Ask ChatGPT'})
    await launcher.fill('/add ' + url)
    await launcher.press('Enter')
    const dialog = page.getByRole('dialog', {name: 'Add bookmark'})
    await dialog.getByPlaceholder('Name', {exact: true}).fill('Draft notes')
    await expect(dialog.getByPlaceholder('URL', {exact: true})).toHaveValue(url)
    await capture(page, directory, '01-add')
    await dialog.getByRole('button', {name: 'Save', exact: true}).click()
    await expect(page.getByRole('link', {name: 'Draft notes', exact: true})).toHaveAttribute('href', url)

    const found = await callBookmarkTool(page, 'search_bookmarks', {query: url})
    assert.equal(found.matches.length, 1)
    const update = {position: found.matches[0].position, changes: {title: 'Published notes'}}
    const input = {revision: found.revision, change: {update}}
    const updated = await callBookmarkTool(page, 'edit_catalog', input)
    assert.equal(updated.ok, true, JSON.stringify(updated.error))
    assert.notEqual(updated.revision, found.revision)
    await writeFile(join(directory, 'update.json'), JSON.stringify({input, updated}, null, 2))

    await page.reload()
    await expectBookmarkTools(page)
    assert.deepEqual(await callBookmarkTool(page, 'list_bookmarks'), updated)
    await page.getByRole('button', {name: 'Quick saves', exact: true}).click()
    await expect(page.getByRole('link', {name: 'Published notes', exact: true})).toHaveAttribute('href', url)
    await capture(page, directory, '02-reload')
    await page.getByRole('link', {name: 'Settings', exact: true}).click()
    const download = page.waitForEvent('download')
    await page.getByRole('button', {name: 'Export JSON', exact: true}).click()
    const path = join(directory, 'backup.json')
    await (await download).saveAs(path)
    const backup = JSON.parse(await readFile(path, 'utf8'))
    assert.equal(backup.version, 2)
    assert.deepEqual(backup.data, updated.catalog)
}

async function visit(directory) {
    const server = await startStaticSite(dist)
    let browser
    try {
        browser = await chromium.launch({args: ['--enable-experimental-web-platform-features']})
        const context = await browser.newContext({locale: 'en-US', serviceWorkers: 'block'})
        await context.route('**/*', route => {
            const url = new URL(route.request().url())
            return url.origin === server.origin ? route.continue() : route.abort()
        })

        const page = await context.newPage()
        page.setDefaultTimeout(10000)
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        if (directory) {
            await context.tracing.start({screenshots: true, snapshots: true, sources: true})
        }

        try {
            const response = await page.goto(server.origin)
            const html = await readFile(join(dist, 'index.html'))
            assert.deepEqual(await response.body(), html)
            await expect(page.getByRole('link', {name: 'ChatGPT', exact: true})).toBeVisible()
            await expectBookmarkTools(page)
            const before = await callBookmarkTool(page, 'list_bookmarks')
            assert.ok(before.ok && before.catalog.length)
            const build = createHash('sha256').update(html).digest('hex')
            const identity = {origin: server.origin, chromium: browser.version(), build}
            console.log(JSON.stringify(identity))
            if (directory) {
                await writeFile(join(directory, 'build.json'), JSON.stringify(identity))
                await proof(page, directory)
            }

            assert.deepEqual(errors, [])
        } finally {
            if (directory) {
                await context.tracing.stop({path: join(directory, 'trace.zip')})
            }
        }
    } finally {
        await browser?.close()
        await server.close()
    }
}

async function run(features) {
    assert.ok(requested.length, 'Choose one or more features from map')
    const specs = new Set()
    for (const id of requested) {
        assert.ok(features.has(id), 'Unknown feature ' + id)
        features.get(id).forEach(spec => specs.add(spec))
    }

    const output = await evidence('run')
    const args = ['test', '--trace=on', '--output', join(output, 'results'), ...specs]
    const result = spawnSync(process.execPath, [join(root, 'node_modules/@playwright/test/cli.js'), ...args], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
    })

    const log = [args.join(' '), result.stdout, result.stderr].join('\n')
    await writeFile(join(output, 'run.log'), log)
    console.log(log)
    if (result.error) {
        throw result.error
    }

    process.exitCode = result.status ?? 1
}

async function evidence(name) {
    const base = join(root, '.cache/verify')
    await mkdir(base, {recursive: true})
    const output = await mkdtemp(join(base, name + '-'))
    console.log(output)
    return output
}

const features = await featureMap()
if (command === 'map') {
    console.log(JSON.stringify(Object.fromEntries(features), null, 2))
} else if (command === 'run') {
    await run(features)
} else if (command === 'doctor' || command === 'proof') {
    await visit(command === 'proof' ? await evidence('proof') : undefined)
} else {
    throw new Error('Use check.mjs map, doctor, proof or run <feature> ...')
}

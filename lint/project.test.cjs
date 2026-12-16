const assert = require('node:assert/strict')
const {test} = require('node:test')
const {ESLint} = require('eslint')

async function rules(source, filePath = 'src/domain/preset.ts') {
    const [report] = await new ESLint().lintText(source + '\n', {filePath})
    assert.equal(report.fatalErrorCount, 0)
    return new Set(report.messages.map(message => message.ruleId))
}

test('the project checks calls, declarations and imports in domain code and Pages Functions', async () => {
    for (const path of ['src/domain/preset.ts', 'functions/api/drive/[action].js']) {
        const original = 'oval(Math.round(215 + radius * Math.cos(theta)), Math.round(220 + radius * Math.sin(theta)), 36, 36)'
        assert.ok((await rules(original, path)).has('inktack/readable-calls'))
        const negative = 'draw(-(100 + radius * Math.sin(theta)), -(220 + radius * Math.cos(theta)))'
        assert.ok((await rules(negative, path)).has('inktack/readable-calls'))
        assert.ok((await rules("scene.listen(document, 'click', handler, true)", path)).has('inktack/named-boolean-arguments'))
        assert.ok((await rules("import local from './draw'\nimport other from 'lib'", path)).has('inktack/grouped-imports'))
        assert.ok(!(await rules('draw(x + w / 2, y + h / 2)', path)).has('inktack/readable-calls'))
    }
})

test('only short coordinate pairs share one declaration', async () => {
    const rule = 'inktack/separate-declarations'
    for (const pair of ['x = -1, y = -1', 'cx = x + w / 2, cy = y + h / 2', 'width = w, height = h']) {
        assert.ok(!(await rules('const ' + pair)).has(rule))
    }

    const rejected = [
        'crossings = 0, length = 0',
        'x = first(), y = next()',
        'x = a && b, y = c',
        'x = 1, y = 2, z = 3',
        'box = 1, boy = 2',
        'x = a < b, y = c === d',
    ]

    for (const pair of rejected) {
        assert.ok((await rules('let ' + pair)).has(rule))
    }
})

test('the same hygiene checks cover source, tests and hidden verification scripts', async () => {
    for (const path of ['src/utils/bundled-favicons.js', 'tests/browser/webmcp.spec.mjs', '.agents/skills/verify-c2tab/check.mjs']) {
        const found = await rules("var run = (value, unused) => { if (value) return true }\ntry { run() } catch (error) { throw new Error('failed') }", path)
        for (const rule of ['no-var', 'curly', 'no-unused-vars', 'preserve-caught-error']) {
            assert.ok(found.has(rule), path + ' ' + rule)
        }
    }

    const ok = await rules('export const f = (_event, value) => value')
    assert.equal(ok.size, 0)
})

test('autofix leaves multiline lists and calls readable', async () => {
    const source = 'run(first,\n    second,\n    third)\n'
    const [result] = await new ESLint({fix: true}).lintText(source, {filePath: 'tests/browser/navigation.spec.mjs'})
    assert.equal(result.output ?? source, source)
})

test('the previous clock calculation fails in a Vue script and a named delay passes', async () => {
    const file = 'src/pages/home/components/MainClock.vue'
    const script = code => rules('<script setup lang="ts">\n' + code + '\n</script>', file)
    const delay = '60_000 - now.getSeconds() * 1_000 - now.getMilliseconds()'
    const rule = 'inktack/readable-calls'
    assert.ok((await script(`window.setTimeout(updateTime, ${delay})`)).has(rule))
    assert.ok(!(await script(`const delay = ${delay}\nwindow.setTimeout(updateTime, delay)`)).has(rule))
    assert.ok((await script("import local from '@/domain/preset'\nimport {ref} from 'vue'")).has('inktack/grouped-imports'))
})

test('only storage owners can access IndexedDB and neither can use localStorage', async () => {
    for (const [consumer, owner] of [
        ['src/stores/site.ts', 'src/stores/browser-state.ts'],
        ['tests/browser/webmcp.spec.mjs', 'tests/browser/support/browser-state.mjs'],
    ]) {
        for (const prefix of ['', 'window.', 'self.', 'globalThis.']) {
            const rule = prefix ? 'no-restricted-properties' : 'no-restricted-globals'
            const access = prefix + "indexedDB.open('c2tab')"
            assert.ok((await rules(access, consumer)).has(rule))
            assert.ok(!(await rules(access, owner)).has(rule))
            assert.ok((await rules(prefix + 'localStorage.clear()', owner)).has(rule))
        }
    }
})

test('browser tests cannot start their own HTTP servers or use native dialogs', async () => {
    const ids = await rules("import {createServer} from 'node:http'\nconfirm('Remove?')", 'tests/browser/navigation.spec.mjs')
    assert.ok(ids.has('no-restricted-imports'))
    assert.ok(ids.has('no-alert'))
})

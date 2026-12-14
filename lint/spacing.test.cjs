const {test} = require('node:test')
const assert = require('node:assert/strict')
const {ESLint} = require('eslint')

test('multiline handlers are separated while adjacent single-line listeners stay together', async () => {
    const source = `this.listen(this.menu, 'keydown', event => {
    event.stopPropagation()
})
this.listen(this.menu, 'click', event => {
    this.returnToTrigger(event)
}, {capture: true})
const dismissOutside = event => {
    this.close(event)
}
this.listen(document, 'pointerdown', dismissOutside, {capture: true})
this.listen(document, 'focusin', dismissOutside)
`

    const options = {filePath: 'src/components/command_menu.js'}
    const [report] = await new ESLint().lintText(source, options)
    assert.deepEqual(report.messages.map(message => message.line), [4, 7, 10])
    const [fixed] = await new ESLint({fix: true}).lintText(source, options)
    assert.equal(fixed.output, source.replaceAll(/^(?:\}\)|\}, \{capture: true\}\)|\})$/gm, '$&\n'))
    assert.deepEqual(fixed.messages, [])
})

test('Vue renders text without assigning raw markup', async () => {
    const eslint = new ESLint()
    const options = {filePath: 'src/components/AppDialog.vue'}
    const [legacy] = await eslint.lintText(`<script setup lang="ts">
document.body.innerHTML = '<form></form>'
</script>
<template><div v-html="html" /></template>
`, options)

    assert.deepEqual(legacy.messages.map(message => message.ruleId), ['no-restricted-syntax', 'vue/no-v-html'])
    const [component] = await eslint.lintText('<template><div>{{ text }}</div></template>\n', options)
    assert.deepEqual(component.messages, [])
})

test('only simple single-line choices are allowed in source, tests and verification scripts', async () => {
    const eslint = new ESLint()
    const snap = `const snap = !constrained && midpoints(w, h).find(m => straight
    ? radius > 1 + 1e-9 && Math.hypot(m.x - dx, m.y - dy) <= near
    : Math.abs(m.x - edge.x) <= Math.min(near, Math.max(5, w / 20))
        && Math.abs(m.y - edge.y) <= Math.min(near, Math.max(5, h / 20)))
`

    const [old] = await eslint.lintText(snap, {filePath: 'src/domain/search-launcher.ts'})
    assert.equal(old.messages.filter(m => m.ruleId === 'inktack/simple-ternary').length, 1)

    const accepted = [
        "locked ? 'Unlock' : 'Lock'",
        "a?.name ?? 'default'",
        "a ? '&&' : '??'",
        'a < b ? c : d',
        `a ? '${'x'.repeat(80)}' : d`,
    ]

    const rejected = [
        'a ? b : c ? d : e',
        'a ? b\n    : c',
        '(a && b) ? c : d',
        'a ? b : c ?? d',
        'a ? f(b ? c : d) : e',
        '!(a && b) ? c : d',
        'a ? f(b || c) : d',
        `a ? '${'x'.repeat(81)}' : d`,
        '(sx < 0) !== (sy < 0) ? -angle : angle',
        '(a ??= b) ? c : d',
        '(a, b) ? c : d',
        'a ? b++ : c',
    ]

    const filePaths = [
        'src/domain/settings.ts',
        'functions/api/drive/[action].js',
        'tests/browser/webmcp.spec.mjs',
        'tests/support/http-server.mjs',
        '.cursor/skills/verify-c2tab/check.mjs',
    ]

    for (const filePath of filePaths) {
        for (const expression of [...accepted, ...rejected]) {
            const [result] = await eslint.lintText(`use(${expression})\n`, {filePath})
            const found = result.messages.some(m => m.ruleId === 'inktack/simple-ternary')
            assert.equal(result.fatalErrorCount, 0, expression)
            assert.equal(found, rejected.includes(expression), filePath + ' ' + expression)
        }
    }
})

test('fallbacks and mixed conditions cannot hide unusable values or operator precedence', async () => {
    const eslint = new ESLint()
    const source = `use((shape?.frame).width)
use(width / scale ?? 1)
use(locked ? true : false)
use(hits < fewest || hits === fewest && cost < shortest)
use(shape?.frame?.width ?? 1)
use(hits < fewest || (hits === fewest && cost < shortest))
`

    const [report] = await eslint.lintText(source, {filePath: 'src/utils/bundled-favicons.js'})
    assert.deepEqual(report.messages.filter(m => m.ruleId !== 'no-undef').map(m => m.ruleId), [
        'no-unsafe-optional-chaining',
        'no-constant-binary-expression',
        'no-unneeded-ternary',
        '@stylistic/no-mixed-operators',
        '@stylistic/no-mixed-operators',
    ])
})

import uno from '@unocss/eslint-config/flat'
import ts from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import stylistic from '@stylistic/eslint-plugin'
import globals from 'globals'

import {invertedPredicates, namedBooleanArguments} from './lint/booleans.mjs'
import {readableCalls} from './lint/calls.mjs'
import {separateDeclarations} from './lint/declarations.mjs'
import {groupedImports} from './lint/imports.mjs'

const simpleTernary = {
    meta: {
        type: 'suggestion',
        messages: {
            branch: 'Keep a ternary to one simple line of at most 90 characters. Use an if statement or extract a named condition.',
        },
    },
    create(context) {
        const reported = new WeakSet()
        function report(node) {
            if (!reported.has(node)) {
                reported.add(node)
                context.report({node, messageId: 'branch'})
            }
        }

        return {
            ConditionalExpression(node) {
                const {start, end} = node.loc
                if (start.line !== end.line || end.column - start.column > 90) {
                    report(node)
                }
            },
            'ConditionalExpression ConditionalExpression': report,
            'ConditionalExpression:has(.test BinaryExpression)': report,
            'ConditionalExpression:has(:matches(LogicalExpression, AssignmentExpression, UpdateExpression, SequenceExpression))': report,
        }
    },
}

const legacyStorage = ['localStorage', 'Use the site or settings store, or tests/browser/support/browser-state.mjs.']

function restrictStorage(...restrictions) {
    return {
        'no-restricted-globals': ['error', ...restrictions.map(([name, message]) => ({name, message}))],
        'no-restricted-properties': ['error', ...restrictions.flatMap(([property, message]) =>
            ['window', 'globalThis', 'self'].map(object => ({object, property, message})))],
    }
}

const app = ['src/**/*.{js,mjs,ts,vue}']
const browserTests = ['tests/{browser,fixtures}/**/*.mjs', '.agents/skills/verify-c2tab/**/*.mjs']
const unused = {args: 'all', argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true}

export default [
    ...ts.configs.recommended.map(config => ({...config, files: ['**/*.{ts,vue}']})),
    ...vue.configs['flat/essential'],
    {...uno, files: ['**/*.vue']},
    {ignores: ['.cache/**', 'dist/**', 'test-results/**', 'coverage/**', 'playwright-report/**']},
    {
        files: ['**/*.{js,cjs,mjs,ts,vue}'],
        plugins: {
            '@stylistic': stylistic,
            inktack: {
                rules: {
                    'simple-ternary': simpleTernary,
                    'readable-calls': readableCalls,
                    'named-boolean-arguments': namedBooleanArguments,
                    'inverted-predicates': invertedPredicates,
                    'grouped-imports': groupedImports,
                    'separate-declarations': separateDeclarations,
                },
            },
        },
        rules: {
            'inktack/simple-ternary': 'error',
            'no-unsafe-optional-chaining': 'error',
            'no-constant-binary-expression': 'error',
            'no-unneeded-ternary': 'error',
            curly: ['error', 'all'],
            'no-debugger': 'error',
            'no-empty': 'error',
            'no-duplicate-imports': 'error',
            'no-undef': 'error',
            'no-dupe-keys': 'error',
            'no-unreachable': 'error',
            'use-isnan': 'error',
            'no-unused-vars': ['error', unused],
            'no-alert': 'error',
            ...restrictStorage(legacyStorage),
            'no-unused-private-class-members': 'error',
            'no-useless-assignment': 'error',
            'no-useless-catch': 'error',
            'preserve-caught-error': 'error',
            'no-throw-literal': 'error',
            'no-var': 'error',
            'prefer-const': ['error', {destructuring: 'all'}],
            'no-dupe-else-if': 'error',
            'no-else-return': 'error',
            '@stylistic/no-multiple-empty-lines': ['error', {max: 1, maxBOF: 0, maxEOF: 0}],
            '@stylistic/lines-between-class-members': ['error', 'always', {exceptAfterSingleLine: true}],
            '@stylistic/dot-location': ['error', 'property'],
            '@stylistic/quotes': ['error', 'single', {avoidEscape: true}],
            '@stylistic/jsx-quotes': ['error', 'prefer-double'],
            '@stylistic/list-style': ['error', {
                overrides: {
                    '()': 'off',
                    '[]': 'off',
                    '<>': 'off',
                    '{}': {singleLine: {spacing: 'never'}},
                },
            }],
            '@stylistic/comma-dangle': ['error', {objects: 'always-multiline', arrays: 'always-multiline'}],
            '@stylistic/no-mixed-operators': ['error', {groups: [['&&', '||']]}],
            '@stylistic/indent': ['error', 4, {SwitchCase: 1}],
            '@stylistic/arrow-spacing': 'error',
            '@stylistic/brace-style': ['error', '1tbs'],
            '@stylistic/key-spacing': 'error',
            '@stylistic/space-infix-ops': 'error',
            '@stylistic/no-trailing-spaces': 'error',
            '@stylistic/eol-last': ['error', 'always'],
            '@stylistic/padding-line-between-statements': ['error', {
                blankLine: 'always',
                prev: ['if', 'try', 'multiline-block-like', 'multiline-expression', 'multiline-const', 'multiline-let', 'multiline-var'],
                next: '*',
            }],
            '@stylistic/comma-spacing': 'error',
            '@stylistic/keyword-spacing': 'error',
            '@stylistic/space-before-blocks': 'error',
            '@stylistic/semi': ['error', 'never'],
        },
    },
    {
        files: [...app, 'functions/**/*.js'],
        rules: {
            'no-console': 'error',
            'max-depth': ['error', 4],
            'inktack/readable-calls': 'error',
            'inktack/named-boolean-arguments': 'error',
            'inktack/grouped-imports': 'error',
            'inktack/separate-declarations': 'error',
        },
        languageOptions: {globals: globals.browser},
    },
    {
        files: ['**/*.{ts,vue}'],
        rules: {
            'no-undef': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': ['error', unused],
            'no-duplicate-imports': ['error', {allowSeparateTypeImports: true}],
        },
    },
    {
        files: ['**/*.vue'],
        languageOptions: {parser: vueParser, parserOptions: {parser: ts.parser}},
        rules: {
            'vue/no-v-html': 'error',
            'no-restricted-syntax': ['error', {
                selector: 'AssignmentExpression[left.property.name=/^(innerHTML|outerHTML|onclick)$/]',
                message: 'Use Vue templates and event bindings.',
            }, {
                selector: 'CallExpression[callee.property.name=/^(createElementNS|insertAdjacentHTML)$/]',
                message: 'Use Vue templates.',
            }],
        },
    },
    {
        files: app,
        ignores: ['src/stores/browser-state.ts'],
        rules: restrictStorage(legacyStorage, ['indexedDB', 'Use the site or settings store.']),
    },
    {
        files: browserTests,
        ignores: ['tests/browser/support/browser-state.mjs'],
        rules: restrictStorage(legacyStorage, ['indexedDB', 'Use tests/browser/support/browser-state.mjs.']),
    },
    {
        files: browserTests,
        rules: {
            'no-restricted-imports': ['error', {
                paths: ['http', 'node:http'].map(name => ({
                    name,
                    importNames: ['createServer', 'Server', 'default'],
                    message: 'Use startTestServer from tests/support/http-server.mjs.',
                })),
            }],
        },
    },
    {files: ['public/**/*.js'], languageOptions: {globals: globals.browser}},
    {files: ['**/*.mjs', '*.ts'], languageOptions: {globals: globals.node}},
    {files: ['tests/**/*.mjs', 'scripts/**/*.mjs', '.agents/**/*.mjs'], languageOptions: {globals: globals.browser}},
    {files: ['**/*.cjs'], languageOptions: {sourceType: 'commonjs', globals: globals.node}},
]

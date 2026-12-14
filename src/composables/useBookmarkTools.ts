import {onMounted, onScopeDispose} from 'vue'

import {BookmarkToolError} from '@/domain/bookmark-input'
import {bookmarkTools} from '@/domain/bookmark-tools'
import {copySiteTree} from '@/domain/site-tree'
import {useSiteStore} from '@/stores/site'

async function revisionToken(revision: string) {
    const bytes = new TextEncoder().encode(JSON.stringify(revision))
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

function conflict(): never {
    throw new BookmarkToolError('conflict', 'The catalog changed. Read it again before writing.')
}

type Tool = typeof bookmarkTools[number]

export function useBookmarkTools() {
    const site = useSiteStore()
    const controller = new AbortController()
    onScopeDispose(() => controller.abort())

    function requireIdleEditor() {
        if (site.hasUnsavedEdits() || site.savingEdits) {
            throw new BookmarkToolError('editing', 'A bookmark edit is in progress. Try again after it finishes.')
        }
    }

    async function run(command: ReturnType<Tool['read']>, signal: AbortSignal) {
        if (command.kind === 'edit') {
            requireIdleEditor()
        }

        const {rawRevision, catalog} = await site.readBookmarkCatalog()
        const revision = await revisionToken(rawRevision ?? `default:${JSON.stringify(catalog)}`)
        signal.throwIfAborted()
        if (command.kind === 'query') {
            return {revision, ...command.run(catalog)}
        }

        if (command.revision !== revision) {
            conflict()
        }

        requireIdleEditor()
        const draft = copySiteTree(catalog)
        command.apply(draft)
        const saved = await site.saveCustomCatalog(draft, rawRevision, signal)
        if (!saved) {
            conflict()
        }

        return {revision: await revisionToken(saved.rawRevision), catalog: saved.catalog}
    }

    function register({read, annotations, ...tool}: Tool): WebMCP.ModelContextTool {
        return {
            ...tool,
            annotations: {...annotations, untrustedContentHint: true},
            async execute(input, {signal}) {
                try {
                    signal.throwIfAborted()
                    return {ok: true, ...await run(read(input), signal)}
                } catch (error) {
                    signal.throwIfAborted()
                    if (error instanceof BookmarkToolError) {
                        return {ok: false, error: {code: error.code, message: error.message}}
                    }

                    return {ok: false, error: {code: 'storage-unavailable', message: 'Could not read or save bookmarks on this device. Try again.'}}
                }
            },
        }
    }

    onMounted(() => {
        const context = document.modelContext
        if (context) {
            const {signal} = controller
            void Promise.all(bookmarkTools.map(async tool => context.registerTool(register(tool), {signal})))
                .catch(() => controller.abort())
        }
    })
}

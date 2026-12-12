<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { MAX_BOOKMARK_FILE_BYTES, parseBrowserBookmarks } from '../bookmark-import'
import BookmarkReviewPanel from './BookmarkReviewPanel.vue'
import { previewDuplicates, previewImport } from '@/domain/bookmark-review'
import type { BookmarkReview } from '@/domain/bookmark-review'
import { useSettingStore } from '@/stores/setting'
import { useSiteStore } from '@/stores/site'

const sites = useSiteStore()
const { bookmarkLabel } = useSettingStore()
const base = computed(() => sites.visibleData)
const fileInput = ref<HTMLInputElement>()
const review = shallowRef<BookmarkReview>()
const source = ref<'import' | 'duplicates'>('import')
const reviewTitle = computed(() => ({
  import: 'Review import',
  duplicates: 'Duplicate bookmarks',
})[source.value])
const emptyMessage = computed(() => ({
  import: 'No new bookmarks or folders to import.',
  duplicates: 'No exact duplicates in the same folder.',
})[source.value])
const importButton = ref<HTMLButtonElement>()
const duplicatesButton = ref<HTMLButtonElement>()
const titleElement = ref<HTMLHeadingElement>()
const bookmarkCount = computed(() => base.value.reduce((total, category) =>
  total + category.groupList.reduce((count, group) => count + group.siteList.length, 0), 0))
const status = ref('')
const pending = ref(false)
let generation = 0

function reset() {
  generation++
  review.value = undefined
  pending.value = false
  status.value = ''
}

watch(base, reset, { flush: 'sync' })
onBeforeUnmount(reset)

function begin(next: typeof source.value) {
  reset()
  source.value = next
  return generation
}

async function importHtml() {
  const input = fileInput.value
  const file = input?.files?.[0]
  if (!input || !file)
    return
  input.value = ''
  const request = begin('import')
  if (file.size > MAX_BOOKMARK_FILE_BYTES) {
    status.value = 'Choose a file of 8 MiB or less.'
    return
  }
  pending.value = true
  try {
    const html = await file.text()
    if (request !== generation)
      return
    const { folders, skipped } = parseBrowserBookmarks(html)
    review.value = previewImport(base.value, folders, bookmarkLabel)
    if (skipped)
      status.value = `Skipped ${skipped} link${skipped === 1 ? '' : 's'} without a valid HTTP or HTTPS address.`
  }
  catch {
    status.value = 'Choose a browser bookmark HTML export with up to 20,000 links, 5,000 folders and 48 folder levels.'
  }
  finally {
    if (request === generation)
      pending.value = false
  }
}

function findDuplicates() {
  begin('duplicates')
  review.value = previewDuplicates(base.value, bookmarkLabel)
}

watch(review, async (next, previous) => {
  await nextTick()
  if (next)
    titleElement.value?.focus()
  else if (previous)
    ({ import: importButton, duplicates: duplicatesButton })[source.value].value?.focus()
})

async function apply() {
  if (pending.value || !review.value?.changes.length)
    return
  pending.value = true
  try {
    if (!await sites.saveCustomCatalog(review.value.catalog)) {
      reset()
      status.value = 'Bookmarks changed in another tab. Reload and preview again.'
      return
    }
    reset()
    status.value = 'Bookmarks saved.'
  }
  catch {
    status.value = 'Your browser could not save the changes. Check the available storage.'
  }
  finally {
    pending.value = false
  }
}
</script>

<template>
  <section class="tool-panel bookmark-toolkit" aria-label="Import bookmarks">
    <div v-show="!review" class="landing">
      <header class="tool-header">
        <h2>Import bookmarks</h2>
      </header>
      <p class="tool-description">
        {{ bookmarkCount ? `${bookmarkCount} bookmark${bookmarkCount === 1 ? '' : 's'}.` : 'Import a bookmark HTML file from your browser.' }}
      </p>
      <div class="tool-actions">
        <button ref="importButton" class="tool-button primary" type="button" :disabled="pending" @click="fileInput?.click()">
          <span i-carbon:upload aria-hidden="true" />Choose HTML file
        </button>
        <input ref="fileInput" type="file" accept=".htm,.html,text/html" hidden @change="importHtml">
        <button v-if="bookmarkCount" ref="duplicatesButton" class="tool-button" type="button" :disabled="pending" @click="findDuplicates">
          Find duplicates
        </button>
      </div>
    </div>
    <template v-if="review">
      <header class="tool-header">
        <h2 ref="titleElement" tabindex="-1">
          {{ reviewTitle }}
        </h2>
      </header>
      <BookmarkReviewPanel :changes="review.changes" :empty-message="emptyMessage" :saving="pending" @apply="apply" @cancel="reset">
        <p v-if="status" role="status">
          {{ status }}
        </p>
      </BookmarkReviewPanel>
    </template>
    <p v-if="pending || (status && !review)" role="status">
      {{ pending ? (review ? 'Saving changes…' : 'Preparing preview…') : status }}
    </p>
  </section>
</template>

<style scoped>
.landing { display: grid; justify-items: start; gap: .75rem; }
.tool-actions { margin-top: .5rem; }
.tool-button [aria-hidden] { margin-inline-end: .45rem; }
</style>

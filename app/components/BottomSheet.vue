<script setup lang="ts">
const props = defineProps<{ open: boolean; label?: string; guard?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()

watch(() => [props.open, dialog.value] as const, ([open, el]) => {
  if (!import.meta.client || !el) return
  if (open && !el.open) el.showModal()
  else if (!open && el.open) el.close()
}, { flush: 'post', immediate: true })

let confirmed = false
const discard = () => (confirmed = !props.guard || confirmDiscard())

function onClick(e: MouseEvent) {
  if (e.target === dialog.value && discard()) dialog.value?.close()
}
function onCancel(e: Event) {
  if (!e.cancelable) confirmed = false
  else if (!discard()) e.preventDefault()
}
function onClose() {
  const keep = props.open && props.guard && !confirmed
  confirmed = false
  if (keep) dialog.value?.showModal()
  else emit('close')
}
</script>

<template>
  <dialog
    ref="dialog"
    :aria-label="label"
    class="sheet fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none max-h-[calc(100dvh-4rem)] overflow-hidden bg-surface text-ink rounded-t-sheet shadow-sheet p-0 sm:inset-0 sm:m-auto sm:max-w-[560px] sm:max-h-[calc(100dvh-6rem)] sm:h-fit sm:rounded-sheet"
    @close="onClose"
    @cancel="onCancel"
    @click="onClick"
  >
    <div class="max-h-[inherit] overflow-y-auto">
      <slot v-if="open" />
    </div>
  </dialog>
</template>

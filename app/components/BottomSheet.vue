<script setup lang="ts">
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()

watch(() => props.open, (open) => {
  if (open && !dialog.value?.open) dialog.value?.showModal()
  else if (!open && dialog.value?.open) dialog.value.close()
}, { flush: 'post' })

function onClick(e: MouseEvent) {
  if (e.target === dialog.value) dialog.value?.close()
}
</script>

<template>
  <dialog
    ref="dialog"
    class="sheet fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none max-h-[calc(100dvh-4rem)] overflow-y-auto bg-surface text-ink rounded-t-sheet shadow-sheet p-0 sm:inset-0 sm:m-auto sm:max-w-[560px] sm:max-h-[calc(100dvh-6rem)] sm:h-fit sm:rounded-sheet"
    @close="emit('close')"
    @click="onClick"
  >
    <slot v-if="open" />
  </dialog>
</template>

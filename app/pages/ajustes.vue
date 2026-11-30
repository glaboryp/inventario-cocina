<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Ajustes' })
const { inventory } = useInventory()
</script>

<template>
  <div class="mx-auto max-w-screen-xl px-4 pt-6 pb-16 space-y-10">
    <h1 class="text-2xl font-semibold tracking-tight">Ajustes</h1>
    <template v-if="inventory">
      <FreezerSettings :inventory="inventory" />
      <CategorySettings :inventory="inventory" />
    </template>
  </div>
</template>

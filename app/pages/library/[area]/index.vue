<template>
  <AppPage :title="area?.name || 'Não encontrado'" back="/">
    <div class="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 pb-24">
      <LinkCard v-for="work in area?.works" :key="work.id" :to="`/library/${area.id}/${work.id}`" :title="work.name" :detail="work.detail" />
      <p v-if="!area" class="text-center text-muted">Página não encontrada</p>
    </div>
  </AppPage>
</template>

<script setup>
const route = useRoute()
const area = findArea(route.params.area)
useHead({ title: `${area?.name || 'Não encontrado'} · Bíblia Sagrada` })
</script>

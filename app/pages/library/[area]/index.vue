<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header>
      <NuxtLink to="/" class="flex w-fit cursor-pointer items-center space-x-2 outline-hidden">
        <AppIcon name="arrow-long-left" class="size-5" />
        <h1>{{ area?.name || 'Não encontrado' }}</h1>
      </NuxtLink>
    </Header>
    <div class="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 pb-24">
      <NuxtLink v-for="work in area?.works" :key="work.id" :to="`/library/${area.id}/${work.id}`" class="continue-card">
        <span class="min-w-0">
          <span class="block font-semibold">{{ work.name }}</span>
          <span class="block text-sm text-muted">{{ work.detail }}</span>
        </span>
        <AppIcon name="arrow-right" class="size-5 shrink-0" />
      </NuxtLink>
      <p v-if="!area" class="text-center text-muted">Página não encontrada</p>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const area = findArea(route.params.area)
useHead({ title: `${area?.name || 'Não encontrado'} · Bíblia Sagrada` })
</script>

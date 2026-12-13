<template>
  <NuxtLayout>
    <div class="flex size-full items-center justify-center">
      <div class="p-1 text-center">
        <h2 class="mb-8 text-9xl font-extrabold">
          <span class="sr-only">Erro</span>{{ error?.statusCode || 404 }}
        </h2>
        <p class="text-2xl font-semibold md:text-3xl">Desculpe, não conseguimos encontrar esta página.</p>
        <p class="mt-4 mb-8">Mas não se preocupe, você pode encontrar muitas outras coisas na nossa página inicial.</p>
        <button
          class="rounded-sm bg-gray-200 px-8 py-3 font-semibold text-gray-700 dark:bg-gray-600 dark:text-gray-100 old:bg-brown-200 old:text-brown-700"
          @click="clearError({ redirect: '/' })"
        >Voltar para a página inicial</button>
      </div>
    </div>
  </NuxtLayout>
</template>

<script setup>
defineProps({ error: { type: Object, default: null } })
</script>

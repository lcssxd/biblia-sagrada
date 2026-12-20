<template>
  <div class="divider-y">
    <div class="flex flex-col gap-2 p-2 select-none">
      <span>Voz</span>
      <div class="relative">
        <select :value="selectedVoice" class="settings-field" aria-label="Voz do narrador" @change="store.setSpeechVoice($event.target.value)">
          <option value="">Automática</option>
          <option v-for="voice in options" :key="voice.id" :value="voice.id">{{ voice.name }}</option>
        </select>
        <AppIcon name="chevron-up-down" class="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 opacity-70" />
      </div>
      <span class="text-sm text-muted">
        {{ options.length ? 'As vozes são as instaladas no aparelho.' : 'Nenhuma voz em português encontrada no aparelho.' }}
        Para ter outras, instale-as nas configurações de conversão de texto em voz.
      </span>
    </div>
    <div class="flex flex-col gap-2 p-2 select-none">
      <span>Velocidade</span>
      <div class="relative">
        <select :value="store.speechRate" class="settings-field" aria-label="Velocidade da narração" @change="store.setSpeechRate($event.target.value)">
          <option v-for="rate in SPEECH_RATES" :key="rate.value" :value="rate.value">{{ rate.name }}</option>
        </select>
        <AppIcon name="chevron-up-down" class="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 opacity-70" />
      </div>
    </div>
    <div class="flex items-center justify-between gap-4 p-2 select-none">
      <span :id="continuousId">
        Narração contínua
        <span class="block text-sm text-muted">Ao terminar um capítulo, começa o próximo</span>
      </span>
      <button
        class="switch"
        role="switch"
        :aria-labelledby="continuousId"
        :aria-checked="store.speechContinuous"
        @click.prevent="store.setSpeechContinuous(!store.speechContinuous)"
      ><span class="switch-thumb" /></button>
    </div>
    <button
      v-if="sample"
      class="flex w-full items-center justify-between p-2 text-left select-none"
      @click.prevent="playSample(() => toast.error('Não foi possível usar esta voz'))"
    >
      <span>Ouvir um exemplo</span>
      <AppIcon name="speaker-wave" class="size-5" />
    </button>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

defineProps({
  sample: { type: Boolean, default: false }
})

const store = useBibleStore()
const toast = useToast()
const { options } = useVoices()
const playSample = useSpeechSample()
const continuousId = useId()

// Voz removida do aparelho: volta a mostrar "Automática"
const selectedVoice = computed(() => (options.value.some(v => v.id === store.speechVoice) ? store.speechVoice : ''))
</script>

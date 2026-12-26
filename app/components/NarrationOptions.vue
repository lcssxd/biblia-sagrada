<template>
  <div class="divider-y">
    <div class="flex flex-col gap-2 p-2 select-none">
      <span>Voz</span>
      <SelectField :value="selectedVoice" :options="voiceOptions" label="Voz do narrador" @change="store.setSpeechVoice" />
      <span class="text-sm text-muted">
        {{ options.length ? 'As vozes são as instaladas no aparelho.' : 'Nenhuma voz em português encontrada no aparelho.' }}
        Para ter outras, instale-as nas configurações de conversão de texto em voz.
      </span>
    </div>
    <div class="flex flex-col gap-2 p-2 select-none">
      <span>Velocidade</span>
      <SelectField :value="store.speechRate" :options="SPEECH_RATES" label="Velocidade da narração" @change="store.setSpeechRate" />
    </div>
    <SwitchRow label="Narração contínua" hint="Ao terminar um capítulo, começa o próximo" :checked="store.speechContinuous" @toggle="store.setSpeechContinuous(!store.speechContinuous)" />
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

const voiceOptions = computed(() => [
  { value: '', name: 'Automática' },
  ...options.value.map(({ id, name }) => ({ value: id, name }))
])

// Voz removida do aparelho: volta a mostrar "Automática"
const selectedVoice = computed(() => (options.value.some(v => v.id === store.speechVoice) ? store.speechVoice : ''))
</script>

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, shallowRef } from 'vue'

/** Dois versículos de 80 letras, de 8 s cada; a voz informa as palavras como cada teste mandar */
const LENGTH = 80
const verse = 'palavra '.repeat(10)
const text = (verse + verse).trim()

describe('posição da voz com fila (app Android)', () => {
  let speakWith, own, heard

  beforeEach(async () => {
    vi.resetModules()
    vi.useFakeTimers()
    vi.stubGlobal('shallowRef', shallowRef)
    vi.stubGlobal('computed', computed)
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(value) { this.text = value } })
    vi.stubGlobal('window', {
      SpeechSynthesisUtterance: true,
      speechSynthesis: { speak: value => { own = value }, cancel: () => {}, getVoices: () => [] }
    })
    ;({ speakWith } = await import('~/composables/useSpeech'))
    start()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const start = () => {
    heard = []
    speakWith({ speechRate: 1, speechVoice: '' }, text, { onWord: at => heard.push(at) }, [0, LENGTH])
    own.onstart()
  }
  const say = charIndex => own.onboundary({ name: 'word', charIndex })

  it('acerta a posição no começo de cada versículo, mesmo sem aviso de palavras', () => {
    vi.advanceTimersByTime(8000)
    expect(Math.max(...heard)).toBeLessThan(LENGTH) // não passa do versículo que está tocando
    own.onpart(LENGTH)
    expect(heard.at(-1)).toBe(LENGTH)
    vi.advanceTimersByTime(4000) // ritmo aprendido no primeiro: metade do segundo
    expect(Math.abs(heard.at(-1) - LENGTH * 1.5)).toBeLessThan(8) // até uma palavra
  })

  it('segue a voz que informa as palavras na hora certa', () => {
    for (let i = 0; i < 10; i++) {
      say(i * 8)
      vi.advanceTimersByTime(800)
    }
    own.onpart(LENGTH)
    heard = []
    vi.advanceTimersByTime(2000)
    expect(heard).toEqual([])
    say(LENGTH + 16)
    expect(heard).toEqual([LENGTH + 16])
  })

  it('deixa de seguir a voz que informa tudo antes de falar', () => {
    for (let i = 0; i < 10; i++) say(i * 8)
    vi.advanceTimersByTime(8000)
    own.onpart(LENGTH)
    heard = []
    for (let i = 0; i < 10; i++) say(LENGTH + i * 8)
    expect(heard).toEqual([])
    vi.advanceTimersByTime(4000)
    expect(Math.abs(heard.at(-1) - LENGTH * 1.5)).toBeLessThan(8) // até uma palavra
  })

  it('não pula para um versículo que ainda não começou a tocar', () => {
    say(LENGTH + 8)
    expect(heard).toEqual([])
  })
})

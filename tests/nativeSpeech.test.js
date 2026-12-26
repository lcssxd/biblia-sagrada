import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createNativeSpeech } from '~/utils/nativeSpeech'

describe('voz do app Android', () => {
  let bridge, handlers, speech, emit

  beforeEach(() => {
    handlers = {}
    bridge = {
      voices: vi.fn(() => JSON.stringify([
        { id: 'pt-br-x-b-network', lang: 'pt-BR', online: true, preferred: false },
        { id: 'pt-br-x-c-local', lang: 'pt-BR', online: false, preferred: false },
        { id: 'pt-br-x-d-local', lang: 'pt-BR', online: false, preferred: true }
      ])),
      speak: vi.fn(),
      cancelSpeech: vi.fn()
    }
    speech = createNativeSpeech(bridge, (event, handler) => { handlers[event] = handler })
    emit = data => handlers.speech(data)
  })

  const utter = text => Object.assign(new speech.SpeechSynthesisUtterance(text), {
    onstart: vi.fn(), onboundary: vi.fn(), onend: vi.fn(), onerror: vi.fn()
  })

  it('lista as vozes: a padrão do aparelho, as instaladas e as que usam internet', () => {
    expect(speech.speechSynthesis.getVoices().map(v => [v.voiceURI, v.name])).toEqual([
      ['pt-br-x-d-local', 'Voz 1'],
      ['pt-br-x-c-local', 'Voz 2'],
      ['pt-br-x-b-network', 'Voz 3 · usa internet']
    ])
  })

  it('recarrega as vozes quando o Android avisa', () => {
    const changed = vi.fn()
    speech.speechSynthesis.addEventListener('voiceschanged', changed)
    speech.speechSynthesis.getVoices()
    handlers.voices()
    speech.speechSynthesis.getVoices()
    expect(changed).toHaveBeenCalledOnce()
    expect(bridge.voices).toHaveBeenCalledTimes(2)
  })

  it('repassa início, palavra e fim', () => {
    const u = utter('No princípio')
    u.voice = { voiceURI: 'x' }
    u.rate = 1.2
    speech.speechSynthesis.speak(u)
    expect(bridge.speak).toHaveBeenCalledWith('1', JSON.stringify([{ at: 0, text: 'No princípio' }]), 'x', 1.2)
    emit({ type: 'start', id: '1' })
    emit({ type: 'word', id: '1', index: 3 })
    expect(u.onboundary).toHaveBeenCalledWith({ name: 'word', charIndex: 3 })
    expect(speech.speechSynthesis.speaking).toBe(true)
    emit({ type: 'end', id: '1' })
    expect(u.onend).toHaveBeenCalledOnce()
    expect(speech.speechSynthesis.speaking).toBe(false)
  })

  it('manda cada versículo para a fila e avisa quando começa', () => {
    const u = Object.assign(utter('um dois. três.'), { starts: [0, 9], onpart: vi.fn() })
    speech.speechSynthesis.speak(u)
    expect(JSON.parse(bridge.speak.mock.calls[0][1])).toEqual([{ at: 0, text: 'um dois. ' }, { at: 9, text: 'três.' }])
    emit({ type: 'part', id: '1', index: 9 })
    expect(u.onpart).toHaveBeenCalledWith(9)
    expect(u.onend).not.toHaveBeenCalled()
  })

  it('ignora avisos da fala cancelada', async () => {
    const first = utter('um')
    const second = utter('dois')
    speech.speechSynthesis.speak(first)
    speech.speechSynthesis.cancel()
    speech.speechSynthesis.speak(second)
    emit({ type: 'end', id: '1' })
    await Promise.resolve()
    expect(first.onend).not.toHaveBeenCalled()
    expect(first.onerror).toHaveBeenCalledWith({ error: 'interrupted' })
    emit({ type: 'error', id: '2', error: 'network' })
    expect(second.onerror).toHaveBeenCalledWith({ error: 'network' })
  })
})

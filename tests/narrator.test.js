import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createNarrator, splitForSpeech } from '~/utils/narrator'

const list = (...texts) => texts.map((text, i) => ({ chapter: 1, verse: i + 1, text }))

describe('narrador', () => {
  let spoken, last, onFinish, onError, narrator
  const end = () => last.onEnd()

  beforeEach(() => {
    spoken = []
    onFinish = vi.fn(() => false)
    onError = vi.fn()
    narrator = createNarrator({
      speak: (text, handlers) => { spoken.push(text); last = handlers },
      cancel: () => {},
      onFinish,
      onError
    })
  })

  it('lê em ordem, pula vazios e termina', () => {
    narrator.start(list('um', '', 'três'))
    expect(narrator.current.value.verse).toBe(1)
    end()
    expect(narrator.current.value.verse).toBe(3)
    end()
    expect(spoken).toEqual(['um', 'três'])
    expect(onFinish).toHaveBeenCalledWith({ manual: false })
    expect(narrator.status.value).toBe('idle')
  })

  it('pausa e recomeça o versículo atual', () => {
    narrator.start(list('um', 'dois'))
    end()
    const old = last
    narrator.pause()
    old.onEnd() // resposta atrasada da fala cancelada
    expect(narrator.current.value.verse).toBe(2)
    expect(narrator.status.value).toBe('paused')
    narrator.resume()
    expect(spoken).toEqual(['um', 'dois', 'dois'])
  })

  it('avança e volta, tocando ou em pausa', () => {
    narrator.start(list('um', 'dois', 'três'))
    narrator.next()
    narrator.previous()
    narrator.previous() // no primeiro, recomeça
    expect(spoken).toEqual(['um', 'dois', 'um', 'um'])
    narrator.pause()
    narrator.next()
    expect(narrator.current.value.verse).toBe(2)
    expect(spoken).toHaveLength(4)
  })

  it('continua ativo enquanto o próximo capítulo carrega e respeita a pausa', () => {
    onFinish.mockReturnValue(true)
    narrator.start(list('um'))
    end()
    expect(narrator.status.value).toBe('playing')
    narrator.next() // sem lista: não faz nada
    expect(onFinish).toHaveBeenCalledTimes(1)
    narrator.pause()
    narrator.start(list('novo'), { intro: 'João, capítulo 2.', paused: true })
    expect(spoken).toEqual(['um'])
    narrator.resume()
    end()
    expect(spoken).toEqual(['um', 'João, capítulo 2.', 'novo'])
  })

  it('parar ignora o que ainda chegar, e erro deixa em pausa', () => {
    narrator.start(list('um', 'dois'))
    last.onError('network')
    expect(narrator.status.value).toBe('paused')
    expect(onError).toHaveBeenCalledWith('network')
    narrator.resume()
    narrator.stop()
    end()
    expect(narrator.status.value).toBe('idle')
    expect(spoken).toEqual(['um', 'um'])
  })

  it('divide textos longos sem perder palavras', () => {
    const text = Array.from({ length: 80 }, (_, i) => `palavra${i}${i % 9 === 0 ? ',' : ''}`).join(' ')
    const chunks = splitForSpeech(text)
    expect(chunks.join(' ')).toBe(text)
    expect(chunks.every(c => c.length <= 181)).toBe(true)
    expect(splitForSpeech('a'.repeat(400)).join('')).toHaveLength(400)
  })
})

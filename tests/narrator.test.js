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

  it('voz cortada retoma da palavra atual, sem erro', () => {
    vi.useFakeTimers()
    narrator.start(list('um dois três', 'quatro'))
    last.onWord(3)
    last.onError('interrupted')
    vi.runAllTimers()
    expect(spoken.at(-1)).toBe('dois três')
    expect(narrator.status.value).toBe('playing')
    expect(onError).not.toHaveBeenCalled()
    // Parou durante a espera: não volta a falar
    last.onError('interrupted')
    narrator.stop()
    vi.runAllTimers()
    expect(spoken).toHaveLength(2)
    vi.useRealTimers()
  })

  it('só avisa e pausa quando a voz falha várias vezes seguidas', () => {
    vi.useFakeTimers()
    narrator.start(list('um', 'dois'))
    for (let i = 0; i < 4; i++) {
      expect(onError).not.toHaveBeenCalled()
      last.onError('network')
      vi.runAllTimers()
    }
    expect(narrator.status.value).toBe('paused')
    expect(onError).toHaveBeenCalledTimes(1)
    narrator.resume()
    narrator.stop()
    end()
    expect(narrator.status.value).toBe('idle')
    expect(spoken).toHaveLength(5)
    vi.useRealTimers()
  })

  it('acompanha a palavra e continua dela depois da pausa', () => {
    narrator.start(list('No <i>princípio</i>, criou Deus'))
    expect(narrator.word.value).toBe(0)
    last.onWord(spoken[0].indexOf('criou'))
    expect(narrator.word.value).toBe(2)
    narrator.pause()
    narrator.resume()
    expect(spoken).toEqual(['No princípio, criou Deus', 'criou Deus'])
    last.onWord('criou '.length)
    expect(narrator.word.value).toBe(3)
    narrator.previous() // volta ao começo do versículo
    expect(spoken.at(-1)).toBe('No princípio, criou Deus')
  })

  it('começa no versículo e na palavra tocados', () => {
    narrator.start(list('um dois', '', 'três quatro cinco'), { from: { verse: 3 }, word: 1 })
    expect(narrator.current.value.verse).toBe(3)
    expect(narrator.word.value).toBe(1)
    expect(spoken).toEqual(['quatro cinco'])
  })

  it('versículo agrupado em outra versão: começa no anterior', () => {
    narrator.start(list('um', 'dois e três', ''), { from: { verse: 3 } })
    expect(narrator.current.value.verse).toBe(2)
  })

  describe('com versículos emendados', () => {
    let joinable, starts
    beforeEach(() => {
      joinable = true
      narrator = createNarrator({
        speak: (text, handlers, at) => { spoken.push(text); last = handlers; starts = at },
        cancel: () => {},
        canJoin: () => joinable,
        onFinish,
        onError
      })
    })

    it('fala tudo de uma vez e acompanha versículo e palavra', () => {
      narrator.start(list('um dois.', '', 'três quatro,', 'cinco seis.'))
      expect(spoken).toEqual(['um dois; três quatro, cinco seis.'])
      last.onWord(spoken[0].indexOf('dois'))
      expect([narrator.current.value.verse, narrator.word.value]).toEqual([1, 1])
      last.onWord(spoken[0].indexOf('três'))
      expect([narrator.current.value.verse, narrator.word.value]).toEqual([3, 0])
      last.onWord(spoken[0].indexOf('seis'))
      expect([narrator.current.value.verse, narrator.word.value]).toEqual([4, 1])
      end()
      expect(onFinish).toHaveBeenCalledWith({ manual: false })
    })

    it('pausa, avança e volta a partir do versículo que está sendo lido', () => {
      narrator.start(list('um.', 'dois três.', 'quatro.'))
      last.onWord(spoken[0].indexOf('três'))
      narrator.pause()
      narrator.resume()
      expect(spoken.at(-1)).toBe('três; quatro.')
      narrator.previous()
      expect(spoken.at(-1)).toBe('um; dois três; quatro.')
      narrator.next()
      expect(spoken.at(-1)).toBe('dois três; quatro.')
    })

    it('anuncia o capítulo sem repetir ao continuar', () => {
      narrator.start(list('um dois.'), { intro: 'João, capítulo 2.' })
      expect(spoken).toEqual(['João, capítulo 2. um dois.'])
      last.onWord(0)
      expect(narrator.word.value).toBe(null)
      last.onWord(spoken[0].indexOf('dois'))
      narrator.pause()
      narrator.resume()
      expect(spoken.at(-1)).toBe('dois.')
    })

    it('limita o tamanho sem partir versículos nem pular nenhum', () => {
      const verse = 'palavra '.repeat(60).trim()
      narrator.start(list(verse, verse, verse, verse))
      expect(spoken[0].length).toBeLessThanOrEqual(1200)
      last.onWord(spoken[0].length - 7)
      end()
      expect(narrator.current.value.verse).toBe(3)
      last.onWord(spoken[1].length - 7)
      end()
      expect(onFinish).toHaveBeenCalledOnce()
    })

    it('voz que para no meio retoma da palavra atual', () => {
      narrator.start(list('um dois.', 'palavra '.repeat(20).trim()))
      last.onWord(spoken[0].indexOf('dois'))
      end()
      expect(spoken.at(-1).startsWith('dois; palavra')).toBe(true)
      expect(narrator.current.value.verse).toBe(1)
    })

    it('com fila na voz, manda o capítulo todo com o começo de cada versículo', () => {
      joinable = 'queue'
      const long = 'palavra '.repeat(100).trim()
      narrator.start(list('um dois.', long, long, 'fim.'), { intro: 'João, capítulo 2.' })
      expect(starts.map(at => spoken[0].slice(at).split(' ')[0])).toEqual(['João,', 'um', 'palavra', 'palavra', 'fim.'])
      expect(spoken[0]).toContain('um dois. palavra')
      last.onWord(starts[2])
      expect([narrator.current.value.verse, narrator.word.value]).toEqual([2, 0])
      end() // o fim só vem depois do último: não repete nada
      expect(spoken).toHaveLength(1)
      expect(onFinish).toHaveBeenCalledOnce()
    })

    it('voz que não informa palavras lê um versículo por vez', () => {
      joinable = false
      narrator.start(list('um.', 'dois.'))
      expect(spoken).toEqual(['um.'])
    })
  })

  it('mantém a contagem das palavras entre trechos', () => {
    const words = Array.from({ length: 90 }, (_, i) => `palavra${i}`)
    narrator.start(list(words.join(' ')))
    end()
    expect(words[narrator.word.value]).toBe(spoken[1].split(' ')[0])
  })

  it('divide textos longos sem perder palavras', () => {
    const text = Array.from({ length: 80 }, (_, i) => `palavra${i}${i % 9 === 0 ? ',' : ''}`).join(' ')
    const chunks = splitForSpeech(text)
    expect(chunks.join(' ')).toBe(text)
    expect(chunks.every(c => c.length <= 181)).toBe(true)
    expect(splitForSpeech('a'.repeat(400)).join('')).toHaveLength(400)
  })
})

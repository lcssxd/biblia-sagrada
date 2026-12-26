import { describe, expect, it } from 'vitest'
import { matchesSaved } from '~/utils/savedSearch'

const item = { reference: '1João 4:8', text: 'Aquele que não ama não conhece a Deus, porque <FI>Deus é<Fi> amor.', note: 'Ler no\nculto de Quarta' }

describe('busca nos salvos', () => {
  it('encontra pelo texto, sem acentos, maiúsculas nem marcações', () => {
    expect(matchesSaved(item, 'NAO  conhece')).toBe(true)
    expect(matchesSaved(item, 'porque deus é amor')).toBe(true)
    expect(matchesSaved(item, 'graça')).toBe(false)
  })

  it('encontra pela referência, com ou sem espaço', () => {
    for (const query of ['1joão', '1 joao 4', '1 João 4:8']) expect(matchesSaved(item, query)).toBe(true)
    expect(matchesSaved(item, '1 joão 5')).toBe(false)
  })

  it('encontra pela anotação', () => {
    expect(matchesSaved(item, 'culto de quarta')).toBe(true)
    expect(matchesSaved({ ...item, note: undefined }, 'culto')).toBe(false)
  })

  it('busca vazia mostra tudo', () => expect(matchesSaved(item, '  ')).toBe(true))
})

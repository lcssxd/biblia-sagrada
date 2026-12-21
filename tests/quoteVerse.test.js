import { describe, expect, it } from 'vitest'
import { quoteVerse } from '~/utils/bibleText'

describe('versículo entre aspas (notificação)', () => {
  it.each([
    ['No princípio criou Deus os céus e a terra.', '“No princípio criou Deus os céus e a terra.”'],
    // Fim de uma fala que começou no versículo anterior
    ['assim será a palavra que sair da minha boca: não voltará para mim vazia.”', '“Assim será a palavra que sair da minha boca: não voltará para mim vazia.”'],
    // Começo de uma fala que continua no próximo
    ['E disse: “Não temas, porque eu sou contigo;', '“E disse: Não temas, porque eu sou contigo;”'],
    // O versículo inteiro é a fala
    ['“Vinde a mim, todos os que estais cansados.”', '“Vinde a mim, todos os que estais cansados.”'],
    // Fala completa no meio
    ['Jesus lhe disse: “Eu sou o caminho.” E foi embora.', '“Jesus lhe disse: ‘Eu sou o caminho.’ E foi embora.”'],
    ['“Venham”, disse ele, “e vejam.”', '“‘Venham’, disse ele, ‘e vejam.’”']
  ])('%s', (text, expected) => {
    expect(quoteVerse(text)).toBe(expected)
  })
})

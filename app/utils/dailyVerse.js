import { dayKey } from './readingStreak'
import dailyVerses from '~/assets/json/verse-of-the-day.json'

/** Primeiro dia da lista (não dá para voltar antes dele) */
export const FIRST_DAILY_DAY = Object.keys(dailyVerses).sort()[0]

/**
 * Versículo do dia: lista selecionada por data (inclui datas especiais como
 * Natal, Páscoa e Ano Novo). Fora do período da lista, repete o ciclo
 * pelo dia do ano para nunca ficar sem versículo.
 */
export const dailyVerseRef = (key = dayKey()) => {
  if (dailyVerses[key]) return dailyVerses[key]
  const list = Object.values(dailyVerses)
  const dayOfYear = (Date.parse(key) - Date.UTC(Number(key.slice(0, 4)), 0, 0)) / 86400000
  return list[dayOfYear % list.length]
}

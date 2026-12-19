import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import dailyVerses from '~/assets/json/verse-of-the-day.json'
import { dailyVerseRef } from '~/utils/dailyVerse'

const loadReminder = state => {
  const shown = []
  let saved = state
  const self = { addEventListener() {}, registration: { showNotification: async (title, options) => shown.push(options.body) } }
  const cache = { match: async () => ({ json: async () => saved }), put: async (_, response) => { saved = await response.json() } }
  const source = readFileSync(new URL('../public/sw-reminder.js', import.meta.url), 'utf8')
  const remind = new Function('self', 'caches', source + '\nreturn remindIfNeeded')(self, { open: async () => cache })
  return { remind, shown }
}

describe('dia no horário de Brasília', () => {
  it('escolhe o versículo pela data', () => {
    expect(dailyVerseRef('2026-12-18')).toEqual(dailyVerses['2026-12-18'])
  })

  it('repete o ciclo fora do período da lista, inclusive em 31 de dezembro', () => {
    const list = Object.values(dailyVerses)
    expect(dailyVerseRef('2028-01-01')).toEqual(list[1])
    expect(dailyVerseRef('2028-12-31')).toEqual(list[366 % list.length])
  })

  it('lembra a partir do horário escolhido em Brasília, uma vez por dia', async () => {
    const { remind, shown } = loadReminder({ enabled: true, time: '08:00', lastRead: '2026-12-18' })
    await remind(new Date('2026-12-19T10:59:00Z')) // 07:59
    expect(shown).toHaveLength(0)
    await remind(new Date('2026-12-19T11:00:00Z')) // 08:00
    await remind(new Date('2026-12-20T02:30:00Z')) // 23:30 do mesmo dia
    expect(shown).toHaveLength(1)
  })
})

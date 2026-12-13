import { describe, expect, it } from 'vitest'
import { addDays, bestStreak, currentStreak, dayKey, weekOf } from '~/utils/readingStreak'

describe('sequência de leitura', () => {
  it('formata a data local', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('soma dias atravessando mês, ano e horário de verão', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02')
  })

  it('conta os dias seguidos até hoje', () => {
    const days = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']
    expect(currentStreak(days, '2026-12-13')).toBe(4)
  })

  it('mantém a sequência se hoje ainda não foi lido', () => {
    expect(currentStreak(['2026-12-11', '2026-12-12'], '2026-12-13')).toBe(2)
  })

  it('zera quando pula um dia', () => {
    expect(currentStreak(['2026-12-10', '2026-12-11'], '2026-12-13')).toBe(0)
    expect(currentStreak([], '2026-12-13')).toBe(0)
  })

  it('calcula o recorde ignorando repetidos e valores inválidos', () => {
    const days = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-03', 'x', '2026-02-10', '2026-02-11']
    expect(bestStreak(days)).toBe(3)
    expect(bestStreak([])).toBe(0)
  })

  it('lista a semana de domingo a sábado', () => {
    const week = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']
    expect(weekOf('2026-12-02')).toEqual(week) // quarta, atravessando o mês
    expect(weekOf('2026-11-29')).toEqual(week) // domingo é o primeiro dia
    expect(weekOf('2026-12-05')).toEqual(week) // sábado é o último
  })
})

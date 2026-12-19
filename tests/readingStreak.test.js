import { describe, expect, it } from 'vitest'
import { addDays, bestStreak, currentStreak, dayKey, daysInYear, weekOf, weekStreak } from '~/utils/readingStreak'

describe('sequência de leitura', () => {
  it('vira o dia à meia-noite de Brasília (UTC-3)', () => {
    expect(dayKey(new Date('2026-12-19T02:59:59Z'))).toBe('2026-12-18')
    expect(dayKey(new Date('2026-12-19T03:00:00Z'))).toBe('2026-12-19')
    expect(dayKey(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12-31')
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

  it('conta semanas seguidas com ao menos uma leitura', () => {
    // semanas de 29/11, 06/12 e 13/12 (hoje é 18/12)
    const days = ['2026-11-30', '2026-12-12', '2026-12-13', '2026-12-18']
    expect(weekStreak(days, '2026-12-18')).toBe(3)
    // semana atual ainda sem leitura: conta até a anterior
    expect(weekStreak(['2026-12-07', '2026-12-12'], '2026-12-16')).toBe(1)
    // pulou uma semana inteira
    expect(weekStreak(['2026-11-30', '2026-12-14'], '2026-12-16')).toBe(1)
    expect(weekStreak([], '2026-12-16')).toBe(0)
  })

  it('conta os dias de leitura no ano', () => {
    const days = ['2025-12-31', '2026-01-01', '2026-06-10', '2026-06-10', '2026-12-18']
    expect(daysInYear(days, '2026-12-18')).toBe(3)
    expect(daysInYear(days, '2025-12-31')).toBe(1)
  })

  it('lista a semana de domingo a sábado', () => {
    const week = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']
    expect(weekOf('2026-12-02')).toEqual(week) // quarta, atravessando o mês
    expect(weekOf('2026-11-29')).toEqual(week) // domingo é o primeiro dia
    expect(weekOf('2026-12-05')).toEqual(week) // sábado é o último
  })
})

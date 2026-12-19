/**
 * Sequência de leitura do versículo do dia.
 * Os dias são guardados como "AAAA-MM-DD" no horário de Brasília (UTC-3),
 * seja qual for o fuso do aparelho: o dia vira à meia-noite do Brasil.
 */
const BRASILIA_OFFSET = -3 * 60 * 60 * 1000
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const isDayKey = value => typeof value === 'string' && DAY_PATTERN.test(value)

/** Dia em Brasília no formato "AAAA-MM-DD" */
export const dayKey = (date = new Date()) => new Date(date.getTime() + BRASILIA_OFFSET).toISOString().slice(0, 10)

// Contas entre dias em UTC, para não depender do fuso nem do horário de verão
const utcDate = key => new Date(`${key}T00:00:00Z`)

export const addDays = (key, amount) => {
  const date = utcDate(key)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/**
 * Dias seguidos até hoje. Se hoje ainda não foi lido, a sequência
 * continua valendo até o fim do dia (conta até ontem).
 */
export const currentStreak = (days, today = dayKey()) => {
  const read = new Set(days)
  let day = read.has(today) ? today : addDays(today, -1)
  let count = 0
  while (read.has(day)) {
    count++
    day = addDays(day, -1)
  }
  return count
}

/** Maior sequência já feita */
export const bestStreak = days => {
  const sorted = [...new Set(days.filter(isDayKey))].sort()
  let best = 0
  let run = 0
  sorted.forEach((day, index) => {
    run = index && addDays(sorted[index - 1], 1) === day ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

/** Domingo da semana do dia */
const sundayOf = key => addDays(key, -utcDate(key).getUTCDay())

/**
 * Semanas seguidas (domingo a sábado) com ao menos uma leitura. Se a semana
 * atual ainda não tem leitura, a sequência continua valendo até ela acabar.
 */
export const weekStreak = (days, today = dayKey()) => {
  const weeks = new Set(days.filter(isDayKey).map(sundayOf))
  let week = sundayOf(today)
  if (!weeks.has(week)) week = addDays(week, -7)
  let count = 0
  while (weeks.has(week)) {
    count++
    week = addDays(week, -7)
  }
  return count
}

/** Dias com leitura no ano do dia informado */
export const daysInYear = (days, today = dayKey()) => {
  const year = today.slice(0, 4)
  return new Set(days.filter(day => isDayKey(day) && day.startsWith(year) && day <= today)).size
}

/** Os 7 dias da semana atual, de domingo a sábado */
export const weekOf = (today = dayKey()) => {
  const sunday = sundayOf(today)
  return Array.from({ length: 7 }, (_, index) => addDays(sunday, index))
}

/**
 * Sequência de leitura do versículo do dia.
 * Os dias são guardados como "AAAA-MM-DD" no horário do aparelho.
 */
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const isDayKey = value => typeof value === 'string' && DAY_PATTERN.test(value)

/** Data local no formato "AAAA-MM-DD" */
export const dayKey = (date = new Date()) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')

export const addDays = (key, amount) => {
  const [year, month, day] = key.split('-').map(Number)
  return dayKey(new Date(year, month - 1, day + amount))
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
const sundayOf = key => {
  const [year, month, day] = key.split('-').map(Number)
  return addDays(key, -new Date(year, month - 1, day).getDay())
}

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
  const [year, month, day] = today.split('-').map(Number)
  const sunday = addDays(today, -new Date(year, month - 1, day).getDay())
  return Array.from({ length: 7 }, (_, index) => addDays(sunday, index))
}

const pad = (n: number) => String(n).padStart(2, '0')

export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const total = y * 12 + (m - 1) + months
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${year}-${pad(month)}-${pad(Math.min(d, last))}`
}

export function defaultExpiry(frozenAt: string): string {
  return addMonths(frozenAt, 12)
}

export function expiryStatus(expiresAt: string | null, today: string): 'expired' | 'soon' | 'ok' | null {
  if (!expiresAt) return null
  if (expiresAt < today) return 'expired'
  return expiresAt < addMonths(today, 2) ? 'soon' : 'ok'
}

export function todayLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

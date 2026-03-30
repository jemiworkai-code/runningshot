/** 초(seconds) → "M:SS" 또는 "H:MM:SS" 형식 */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

/** 초 + 거리 → "M'SS\"" 형식 페이스 */
export function formatPace(seconds: number, distanceKm: number): string {
  if (distanceKm <= 0 || seconds <= 0) return "--'--\""
  const paceSeconds = seconds / distanceKm
  const m = Math.floor(paceSeconds / 60)
  const s = Math.round(paceSeconds % 60)
  return `${m}'${String(s).padStart(2, '0')}"`
}

/** 'YYYY-MM-DD' → '2025.03.30 (일)' */
export function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const days = ['일', '월', '화', '수', '목', '금', '토']
  return `${year}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')} (${days[date.getDay()]})`
}

/** 'YYYY-MM-DD' → '3월 30일' */
export function formatDateShort(dateStr: string): string {
  const [, month, day] = dateStr.split('-').map(Number)
  return `${month}월 ${day}일`
}

/** 'MM:SS' 또는 'HH:MM:SS' → 초 */
export function parseDuration(timeStr: string): number {
  const parts = timeStr.split(':').map(Number)
  if (parts.some(isNaN)) return 0
  if (parts.length === 2) return parts[0] * 60 + parts[1]
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  return 0
}

/** 초 → 'MM:SS' 또는  'HH:MM:SS' (input용) */
export function secondsToTimeInput(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** 오늘 날짜를 'YYYY-MM-DD' 형식으로 */
export function todayString(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

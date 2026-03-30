export interface Run {
  id: string
  date: string           // 'YYYY-MM-DD'
  distance_km: number
  duration_seconds: number
  calories: number | null
  memo: string | null
  photo_url: string | null
  created_at: string
}

export interface RunFormData {
  date: string
  distance_km: string    // 입력값은 string으로 받아서 나중에 변환
  duration: string       // 'MM:SS' 또는 'HH:MM:SS'
  calories: string
  memo: string
}

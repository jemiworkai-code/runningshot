import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

// 브라우저에서만 경고 출력 (빌드 시 오류 방지)
if (typeof window !== 'undefined' && (!supabaseUrl || !supabaseAnonKey)) {
  console.error(
    '⚠️ Supabase 환경변수가 설정되지 않았습니다.\n' +
    '.env.local.example 파일을 복사해서 .env.local 을 만들고 값을 채워주세요.'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)

/** 사진 저장 버킷 이름 (Supabase Storage에서 동일한 이름으로 생성 필요) */
export const PHOTO_BUCKET = 'run-photos'

/** 사진을 Storage에 업로드하고 공개 URL을 반환 */
export async function uploadPhoto(file: File, runId: string): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg'
  const path = `${runId}.${ext}`

  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { upsert: true })

  if (error) throw error

  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

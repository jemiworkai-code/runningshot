'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase, uploadPhoto } from '@/lib/supabase'
import { parseDuration, todayString } from '@/lib/utils'

export default function NewRunPage() {
  const router = useRouter()

  const [form, setForm] = useState({
    date: todayString(),
    distance_km: '',
    duration: '',       // 'MM:SS' 또는 'HH:MM:SS'
    calories: '',
    memo: '',
  })
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // 파일 크기 제한 (10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('사진 크기는 10MB 이하여야 합니다.')
      return
    }

    setPhotoFile(file)
    const url = URL.createObjectURL(file)
    setPhotoPreview(url)
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {}
    if (!form.date) newErrors.date = '날짜를 입력하세요'
    if (!form.distance_km || isNaN(Number(form.distance_km)) || Number(form.distance_km) <= 0) {
      newErrors.distance_km = '거리를 올바르게 입력하세요'
    }
    if (!form.duration || parseDuration(form.duration) <= 0) {
      newErrors.duration = '시간을 MM:SS 또는 HH:MM:SS 형식으로 입력하세요'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)

    try {
      const duration_seconds = parseDuration(form.duration)

      // 1단계: runs 테이블에 insert
      const { data: run, error: insertError } = await supabase
        .from('runs')
        .insert({
          date: form.date,
          distance_km: Number(form.distance_km),
          duration_seconds,
          calories: form.calories ? Number(form.calories) : null,
          memo: form.memo || null,
          photo_url: null,
        })
        .select()
        .single()

      if (insertError) throw insertError

      // 2단계: 사진이 있으면 업로드 후 photo_url 업데이트
      if (photoFile && run) {
        const photoUrl = await uploadPhoto(photoFile, run.id)
        const { error: updateError } = await supabase
          .from('runs')
          .update({ photo_url: photoUrl })
          .eq('id', run.id)
        if (updateError) throw updateError
      }

      router.push('/')
      router.refresh()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '저장 실패'
      alert(`오류가 발생했습니다: ${msg}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-4 flex items-center gap-3">
        <Link href="/" className="p-1 -ml-1">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>
        <h1 className="text-lg font-bold text-gray-900">새 기록</h1>
      </header>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
        <div className="px-5 py-6 space-y-5">

          {/* 날짜 */}
          <Field label="날짜" error={errors.date}>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className={inputClass(!!errors.date)}
            />
          </Field>

          {/* 거리 */}
          <Field label="거리 (km)" error={errors.distance_km}>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="예: 5.42"
              value={form.distance_km}
              onChange={(e) => setForm({ ...form, distance_km: e.target.value })}
              className={inputClass(!!errors.distance_km)}
            />
          </Field>

          {/* 시간 */}
          <Field label="시간 (MM:SS 또는 HH:MM:SS)" error={errors.duration}>
            <input
              type="text"
              placeholder="예: 28:30 또는 1:05:20"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              className={inputClass(!!errors.duration)}
            />
            {form.duration && parseDuration(form.duration) > 0 && (
              <p className="text-xs text-[#FC4C02] mt-1">
                = {parseDuration(form.duration)}초
              </p>
            )}
          </Field>

          {/* 칼로리 */}
          <Field label="칼로리 (선택)">
            <input
              type="number"
              min="0"
              placeholder="예: 320"
              value={form.calories}
              onChange={(e) => setForm({ ...form, calories: e.target.value })}
              className={inputClass(false)}
            />
          </Field>

          {/* 메모 */}
          <Field label="메모 (선택)">
            <textarea
              placeholder="오늘 러닝 어땠나요?"
              value={form.memo}
              onChange={(e) => setForm({ ...form, memo: e.target.value })}
              rows={3}
              className={`${inputClass(false)} resize-none`}
            />
          </Field>

          {/* 사진 업로드 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              인증샷 (선택)
            </label>
            {photoPreview ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="미리보기"
                  className="w-full h-48 object-cover rounded-2xl bg-gray-100"
                />
                <button
                  type="button"
                  onClick={() => { setPhotoFile(null); setPhotoPreview(null) }}
                  className="absolute top-2 right-2 bg-black/60 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm"
                >
                  ✕
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center h-36 border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5">
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="12" cy="13" r="4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <p className="text-sm text-gray-400 mt-2">사진 선택</p>
                <p className="text-xs text-gray-300 mt-0.5">JPG, PNG, HEIC · 최대 10MB</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* 저장 버튼 */}
        <div className="sticky bottom-0 px-5 py-4 bg-white border-t border-gray-100">
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#FC4C02] text-white font-bold py-4 rounded-2xl text-base disabled:opacity-60 active:opacity-80 transition-opacity"
          >
            {saving ? '저장 중...' : '기록 저장하기'}
          </button>
        </div>
      </form>
    </div>
  )
}

function inputClass(hasError: boolean) {
  return `w-full px-4 py-3 rounded-xl border text-sm text-gray-900 outline-none transition-colors
    placeholder:text-gray-300
    ${hasError
      ? 'border-red-300 bg-red-50 focus:border-red-400'
      : 'border-gray-200 bg-gray-50 focus:border-[#FC4C02] focus:bg-white'
    }`
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}

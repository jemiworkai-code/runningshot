'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { supabase, uploadPhoto } from '@/lib/supabase'
import { Run } from '@/lib/types'
import { formatDate, formatDuration, formatPace } from '@/lib/utils'

export default function RunDetailPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()

  const [run, setRun] = useState<Run | null>(null)
  const [loading, setLoading] = useState(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchRun()
  }, [id])  // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchRun() {
    const { data, error } = await supabase
      .from('runs')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      router.push('/')
      return
    }
    setRun(data)
    setLoading(false)
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      const { error } = await supabase.from('runs').delete().eq('id', id)
      if (error) throw error
      router.push('/')
    } catch (err: unknown) {
      alert('삭제 실패: ' + (err instanceof Error ? err.message : ''))
      setDeleting(false)
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !run) return
    if (file.size > 10 * 1024 * 1024) {
      alert('사진 크기는 10MB 이하여야 합니다.')
      return
    }

    setUploadingPhoto(true)
    try {
      const photoUrl = await uploadPhoto(file, run.id)
      const { error } = await supabase
        .from('runs')
        .update({ photo_url: photoUrl })
        .eq('id', id)
      if (error) throw error
      setRun({ ...run, photo_url: photoUrl })
    } catch (err: unknown) {
      alert('사진 업로드 실패: ' + (err instanceof Error ? err.message : ''))
    } finally {
      setUploadingPhoto(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-6 h-6 border-2 border-[#FC4C02] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!run) return null

  const pace = formatPace(run.duration_seconds, Number(run.distance_km))

  return (
    <div className="flex flex-col min-h-screen">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-1 -ml-1">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          <h1 className="text-lg font-bold text-gray-900">러닝 상세</h1>
        </div>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="text-sm text-red-400 font-medium px-2 py-1"
        >
          삭제
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {/* 날짜 */}
        <div className="px-5 pt-6 pb-2">
          <p className="text-sm text-gray-400 font-medium">{formatDate(run.date)}</p>
        </div>

        {/* 메인 스탯: 거리 */}
        <div className="px-5 pb-4">
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-black text-gray-900 leading-none tracking-tight">
              {Number(run.distance_km).toFixed(2)}
            </span>
            <span className="text-xl text-gray-500 font-medium">km</span>
          </div>
        </div>

        {/* 서브 스탯 카드들 */}
        <div className="px-5 grid grid-cols-3 gap-3">
          <StatCard
            label="시간"
            value={formatDuration(run.duration_seconds)}
            icon="⏱"
          />
          <StatCard
            label="페이스"
            value={pace}
            unit="/km"
            icon="⚡"
          />
          {run.calories && (
            <StatCard
              label="칼로리"
              value={String(run.calories)}
              unit="kcal"
              icon="🔥"
            />
          )}
        </div>

        {/* 메모 */}
        {run.memo && (
          <div className="mx-5 mt-4 bg-gray-50 rounded-2xl px-4 py-3">
            <p className="text-xs text-gray-400 font-medium mb-1">메모</p>
            <p className="text-sm text-gray-700 leading-relaxed">{run.memo}</p>
          </div>
        )}

        {/* 사진 섹션 */}
        <div className="px-5 mt-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-gray-700">인증샷</p>
            {!run.photo_url && (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="text-xs text-[#FC4C02] font-semibold disabled:opacity-50"
              >
                {uploadingPhoto ? '업로드 중...' : '+ 사진 추가'}
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          {run.photo_url ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={run.photo_url}
                alt="러닝 인증샷"
                className="w-full rounded-2xl object-cover max-h-80 bg-gray-100"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-semibold px-3 py-1.5 rounded-full"
              >
                {uploadingPhoto ? '...' : '사진 변경'}
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="w-full h-36 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center bg-gray-50 disabled:opacity-50"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="12" cy="13" r="4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <p className="text-sm text-gray-400 mt-2">
                {uploadingPhoto ? '업로드 중...' : '사진을 추가하세요'}
              </p>
            </button>
          )}
        </div>

        {/* 인증 카드 만들기 버튼 */}
        {run.photo_url && (
          <div className="px-5 mt-4 mb-8">
            <Link
              href={`/runs/${run.id}/card`}
              className="flex items-center justify-center gap-2 w-full bg-gray-900 text-white font-bold py-4 rounded-2xl text-base active:opacity-80 transition-opacity"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M3 9h18M9 21V9" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              인증 카드 만들기
            </Link>
          </div>
        )}

        {!run.photo_url && <div className="mb-8" />}
      </div>

      {/* 삭제 확인 모달 */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-end z-50">
          <div className="w-full max-w-[430px] mx-auto bg-white rounded-t-3xl p-6">
            <h3 className="text-lg font-bold text-gray-900 text-center">기록을 삭제할까요?</h3>
            <p className="text-sm text-gray-500 text-center mt-2">삭제한 기록은 복구할 수 없습니다.</p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 border border-gray-200 text-gray-700 font-semibold py-3.5 rounded-xl"
              >
                취소
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-500 text-white font-semibold py-3.5 rounded-xl disabled:opacity-60"
              >
                {deleting ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, unit, icon }: { label: string; value: string; unit?: string; icon: string }) {
  return (
    <div className="bg-gray-50 rounded-2xl px-3 py-4 text-center">
      <p className="text-lg">{icon}</p>
      <p className="text-base font-black text-gray-900 mt-1 leading-none">
        {value}
        {unit && <span className="text-xs font-normal text-gray-500">{unit}</span>}
      </p>
      <p className="text-xs text-gray-400 mt-1">{label}</p>
    </div>
  )
}

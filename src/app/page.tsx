'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Run } from '@/lib/types'
import { formatDuration, formatPace, formatDate } from '@/lib/utils'

export default function HomePage() {
  const [runs, setRuns] = useState<Run[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchRuns()
  }, [])

  async function fetchRuns() {
    try {
      const { data, error } = await supabase
        .from('runs')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      setRuns(data ?? [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '불러오기 실패')
    } finally {
      setLoading(false)
    }
  }

  const totalDistance = runs.reduce((sum, r) => sum + Number(r.distance_km), 0)
  const totalRuns = runs.length

  return (
    <div className="flex flex-col min-h-screen">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black tracking-tight text-gray-900">RunSnap</h1>
          <p className="text-xs text-gray-400 mt-0.5">러닝 기록 & 인증샷</p>
        </div>
        <Link
          href="/runs/new"
          className="flex items-center gap-1.5 bg-[#FC4C02] text-white text-sm font-semibold px-4 py-2 rounded-full active:opacity-80 transition-opacity"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14" strokeLinecap="round"/>
          </svg>
          기록하기
        </Link>
      </header>

      {/* 총계 카드 */}
      {totalRuns > 0 && (
        <div className="mx-4 mt-4 bg-gray-950 text-white rounded-2xl px-5 py-4 flex items-center justify-around">
          <div className="text-center">
            <p className="text-2xl font-black">{totalDistance.toFixed(1)}</p>
            <p className="text-xs text-gray-400 mt-0.5">총 거리 (km)</p>
          </div>
          <div className="w-px h-8 bg-gray-700" />
          <div className="text-center">
            <p className="text-2xl font-black">{totalRuns}</p>
            <p className="text-xs text-gray-400 mt-0.5">총 러닝</p>
          </div>
          <div className="w-px h-8 bg-gray-700" />
          <div className="text-center">
            <p className="text-2xl font-black">
              {totalRuns > 0 ? (totalDistance / totalRuns).toFixed(1) : '0'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">평균 거리</p>
          </div>
        </div>
      )}

      {/* 본문 */}
      <main className="flex-1 px-4 py-4 space-y-3">
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-[#FC4C02] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm text-red-600 font-medium">연결 오류</p>
            <p className="text-xs text-red-500 mt-1">{error}</p>
            <p className="text-xs text-gray-500 mt-2">
              .env.local 파일에 Supabase 설정이 올바른지 확인하세요.
            </p>
          </div>
        )}

        {!loading && !error && runs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5">
                <path d="M13 6l4 4-8 8H5v-4l8-8z" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M13 6l2-2 3 3-2 2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p className="text-gray-900 font-semibold">첫 러닝을 기록해보세요</p>
            <p className="text-sm text-gray-400 mt-1">기록하기 버튼을 눌러 시작하세요</p>
            <Link
              href="/runs/new"
              className="mt-6 bg-[#FC4C02] text-white font-semibold px-6 py-3 rounded-full text-sm"
            >
              지금 기록하기
            </Link>
          </div>
        )}

        {!loading && runs.map((run) => (
          <RunListItem key={run.id} run={run} />
        ))}
      </main>
    </div>
  )
}

function RunListItem({ run }: { run: Run }) {
  return (
    <Link href={`/runs/${run.id}`}>
      <div className="bg-white border border-gray-100 rounded-2xl p-4 flex gap-3 active:bg-gray-50 transition-colors shadow-sm">
        {/* 왼쪽: 텍스트 정보 */}
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400 font-medium">{formatDate(run.date)}</p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-3xl font-black text-gray-900 leading-none">
              {Number(run.distance_km).toFixed(2)}
            </span>
            <span className="text-sm text-gray-500 font-medium">km</span>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <Stat
              label="시간"
              value={formatDuration(run.duration_seconds)}
            />
            <Stat
              label="페이스"
              value={formatPace(run.duration_seconds, Number(run.distance_km))}
            />
            {run.calories && (
              <Stat label="칼로리" value={`${run.calories}`} unit="kcal" />
            )}
          </div>
          {run.memo && (
            <p className="text-xs text-gray-500 mt-2 truncate">{run.memo}</p>
          )}
        </div>

        {/* 오른쪽: 사진 썸네일 또는 카메라 아이콘 */}
        <div className="flex flex-col items-end justify-between">
          {run.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={run.photo_url}
              alt="러닝 사진"
              className="w-16 h-16 rounded-xl object-cover bg-gray-100"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="12" cy="13" r="4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          )}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="2">
            <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>
    </Link>
  )
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-semibold text-gray-800">
        {value}
        {unit && <span className="text-xs font-normal text-gray-500 ml-0.5">{unit}</span>}
      </p>
    </div>
  )
}

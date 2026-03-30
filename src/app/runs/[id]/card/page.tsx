'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Run } from '@/lib/types'
import { formatDate, formatDuration, formatPace } from '@/lib/utils'

// 캔버스 크기: 인스타그램 4:5 비율
const CANVAS_W = 1080
const CANVAS_H = 1350

export default function CardPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()

  const [run, setRun] = useState<Run | null>(null)
  const [loading, setLoading] = useState(true)
  const [rendering, setRendering] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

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

  // run이 로드되면 캔버스 그리기
  useEffect(() => {
    if (run) {
      drawCard(run)
    }
  }, [run])  // eslint-disable-line react-hooks/exhaustive-deps

  async function drawCard(run: Run) {
    const canvas = canvasRef.current
    if (!canvas) return
    setRendering(true)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = CANVAS_W
    canvas.height = CANVAS_H

    // 배경: 진한 검정 (사진 없을 때도 괜찮게)
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    if (run.photo_url) {
      // 사진 로드 (CORS 우회: Supabase public bucket은 CORS 허용됨)
      try {
        const img = await loadImage(run.photo_url)
        drawCoverImage(ctx, img, CANVAS_W, CANVAS_H)
      } catch {
        // 사진 로드 실패 시 배경만 유지
        drawGradientBackground(ctx, CANVAS_W, CANVAS_H)
      }
    } else {
      // 사진 없을 때: 그라디언트 배경
      drawGradientBackground(ctx, CANVAS_W, CANVAS_H)
    }

    // 반투명 오버레이 (하단 60%)
    const gradientStart = CANVAS_H * 0.3
    const overlay = ctx.createLinearGradient(0, gradientStart, 0, CANVAS_H)
    overlay.addColorStop(0, 'rgba(0,0,0,0)')
    overlay.addColorStop(0.35, 'rgba(0,0,0,0.6)')
    overlay.addColorStop(1, 'rgba(0,0,0,0.92)')
    ctx.fillStyle = overlay
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // --- 텍스트 그리기 ---

    // 브랜드 (좌상단)
    ctx.fillStyle = '#FC4C02'
    ctx.font = `700 ${px(36)} "Inter", -apple-system, sans-serif`
    ctx.fillText('RunSnap', px(60), px(80))

    // 날짜 (브랜드 아래)
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.font = `400 ${px(32)} "Inter", -apple-system, sans-serif`
    ctx.fillText(formatDate(run.date), px(60), px(130))

    // 거리 (메인 숫자, 가운데 아래쪽)
    const distY = CANVAS_H * 0.62
    ctx.fillStyle = '#ffffff'
    ctx.font = `900 ${px(220)} "Inter", -apple-system, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText(Number(run.distance_km).toFixed(2), CANVAS_W / 2, distY)

    // KM 단위
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = `600 ${px(64)} "Inter", -apple-system, sans-serif`
    ctx.fillText('KM', CANVAS_W / 2, distY + px(80))

    // 구분선
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(px(60), CANVAS_H * 0.78)
    ctx.lineTo(CANVAS_W - px(60), CANVAS_H * 0.78)
    ctx.stroke()

    // 하단 스탯 3개: 시간 | 페이스 | 칼로리
    const statsY = CANVAS_H * 0.88
    const labelY = statsY + px(52)
    const duration = formatDuration(run.duration_seconds)
    const pace = formatPace(run.duration_seconds, Number(run.distance_km))

    // 칼로리가 없으면 2개만, 있으면 3개
    const stats = [
      { label: '시간', value: duration },
      { label: '페이스', value: pace },
      ...(run.calories ? [{ label: '칼로리', value: `${run.calories}kcal` }] : []),
    ]

    const statWidth = (CANVAS_W - px(120)) / stats.length

    stats.forEach((stat, i) => {
      const x = px(60) + statWidth * i + statWidth / 2

      ctx.fillStyle = '#ffffff'
      ctx.font = `700 ${px(56)} "Inter", -apple-system, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillText(stat.value, x, statsY)

      ctx.fillStyle = 'rgba(255,255,255,0.45)'
      ctx.font = `400 ${px(30)} "Inter", -apple-system, sans-serif`
      ctx.fillText(stat.label, x, labelY)
    })

    // 메모
    if (run.memo) {
      const memoY = CANVAS_H - px(70)
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.font = `400 italic ${px(30)} "Inter", -apple-system, sans-serif`
      ctx.textAlign = 'center'
      // 메모가 너무 길면 자르기
      const maxMemo = run.memo.length > 40 ? run.memo.substring(0, 40) + '...' : run.memo
      ctx.fillText(`"${maxMemo}"`, CANVAS_W / 2, memoY)
    }

    // 텍스트 정렬 초기화
    ctx.textAlign = 'left'
    setRendering(false)
  }

  function handleDownload() {
    const canvas = canvasRef.current
    if (!canvas) return

    const link = document.createElement('a')
    const dateStr = run?.date.replace(/-/g, '') ?? 'run'
    link.download = `runsnap_${dateStr}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-6 h-6 border-2 border-[#FC4C02] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!run) return null

  return (
    <div className="flex flex-col min-h-screen bg-gray-950">
      {/* 헤더 */}
      <header className="px-5 py-4 flex items-center gap-3">
        <Link href={`/runs/${id}`} className="p-1 -ml-1">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>
        <h1 className="text-lg font-bold text-white">인증 카드</h1>
      </header>

      {/* 캔버스 미리보기 */}
      <div className="px-4 flex-1 flex flex-col items-center">
        <div className="w-full relative" style={{ paddingBottom: `${(CANVAS_H / CANVAS_W) * 100}%` }}>
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full rounded-2xl"
            style={{ imageRendering: 'auto' }}
          />
          {rendering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-2xl">
              <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {/* 설명 */}
        <p className="text-gray-500 text-xs mt-4 text-center">
          카드를 길게 눌러 저장하거나,<br />아래 버튼으로 다운로드하세요
        </p>

        {/* 다운로드 버튼 */}
        <div className="w-full mt-4 pb-8 space-y-3">
          <button
            onClick={handleDownload}
            disabled={rendering}
            className="w-full bg-[#FC4C02] text-white font-bold py-4 rounded-2xl text-base disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="7 10 12 15 17 10" strokeLinecap="round" strokeLinejoin="round"/>
              <line x1="12" y1="15" x2="12" y2="3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            이미지 다운로드
          </button>

          {/* 공유 버튼 (Web Share API 지원 기기에서만 표시) */}
          <ShareButton canvasRef={canvasRef} run={run} />
        </div>
      </div>
    </div>
  )
}

// 공유 버튼: navigator.share 지원 시에만 렌더
function ShareButton({ canvasRef, run }: { canvasRef: React.RefObject<HTMLCanvasElement>; run: Run }) {
  const [supported, setSupported] = useState(false)

  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && 'share' in navigator)
  }, [])

  if (!supported) return null

  async function handleShare() {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.toBlob(async (blob) => {
      if (!blob) return
      try {
        const file = new File([blob], `runsnap_${run.date}.png`, { type: 'image/png' })
        await navigator.share({
          title: 'RunSnap 러닝 기록',
          text: `${Number(run.distance_km).toFixed(2)}km 완주! 🏃`,
          files: [file],
        })
      } catch {
        // 취소 또는 실패 (무시)
      }
    }, 'image/png')
  }

  return (
    <button
      onClick={handleShare}
      className="w-full bg-white/10 text-white font-semibold py-4 rounded-2xl text-base flex items-center justify-center gap-2"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="18" cy="5" r="3"/>
        <circle cx="6" cy="12" r="3"/>
        <circle cx="18" cy="19" r="3"/>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" strokeLinecap="round"/>
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" strokeLinecap="round"/>
      </svg>
      공유하기
    </button>
  )
}

// ── 캔버스 헬퍼 함수들 ──────────────────────────────

/** 논리 픽셀 → 캔버스 픽셀 (1080 기준) */
function px(n: number): number {
  return n
}

/** 이미지를 Promise로 로드 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** cover 모드로 이미지를 캔버스에 그리기 */
function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number
) {
  const imgRatio = img.width / img.height
  const canvasRatio = cw / ch

  let sx = 0, sy = 0, sw = img.width, sh = img.height

  if (imgRatio > canvasRatio) {
    // 이미지가 더 가로로 넓음: 좌우를 자름
    sw = img.height * canvasRatio
    sx = (img.width - sw) / 2
  } else {
    // 이미지가 더 세로로 긴: 상하를 자름 (상단 기준)
    sh = img.width / canvasRatio
    sy = 0  // 상단부터
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch)
}

/** 사진 없을 때 쓰는 그라디언트 배경 */
function drawGradientBackground(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
  const grad = ctx.createLinearGradient(0, 0, cw, ch)
  grad.addColorStop(0, '#1a1a2e')
  grad.addColorStop(0.5, '#16213e')
  grad.addColorStop(1, '#0f3460')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, cw, ch)

  // 장식 원
  ctx.beginPath()
  ctx.arc(cw * 0.8, ch * 0.2, 280, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(252, 76, 2, 0.08)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cw * 0.1, ch * 0.7, 200, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(252, 76, 2, 0.05)'
  ctx.fill()
}

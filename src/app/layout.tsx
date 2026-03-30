import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'RunSnap',
  description: '러닝 기록 & 인증샷 생성',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body className={`${inter.className} bg-gray-100 min-h-screen`}>
        {/* 모바일 우선 레이아웃: 최대 너비 430px 중앙 정렬 */}
        <div className="max-w-[430px] mx-auto bg-white min-h-screen relative">
          {children}
        </div>
      </body>
    </html>
  )
}

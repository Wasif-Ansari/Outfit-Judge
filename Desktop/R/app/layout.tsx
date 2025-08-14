import './globals.css'
import type { Metadata } from 'next'
import { Bodoni_Moda, Inter } from 'next/font/google'

const display = Bodoni_Moda({ subsets: ['latin'], weight: ['400','600','700'], variable: '--font-display' })
const body = Inter({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'Gemini Vision Demo (Next.js)',
  description: 'Stream responses from a Gemini multimodal model',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
  <body className={`${body.variable} ${display.variable}`}>{children}</body>
    </html>
  )
}

import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'WA Power Accountability Action Hub',
  description: 'Ask Puget Sound Energy and Washington officials for a plan to prevent outages, track infrastructure costs and hold utilities accountable.',
  icons: { icon: '/favicon.svg' },
  referrer: 'no-referrer',
}
export default function RootLayout({ children }: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}

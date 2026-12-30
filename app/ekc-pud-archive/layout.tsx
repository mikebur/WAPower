import type { ReactNode } from 'react'
import ArchiveFrame from './ArchiveFrame'
import './archive.css'

export const metadata = {
  title: 'East King County PUD Archive | WA Power Accountability',
  description:
    'Read the 2019 to 2022 campaign for a public utility district in East King County. Search captured pages and campaign documents.',
  formatDetection: { telephone: false, email: false, address: false },
}

export default function Layout({ children }: { children: ReactNode }) {
  return <ArchiveFrame>{children}</ArchiveFrame>
}

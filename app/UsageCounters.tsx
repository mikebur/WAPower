'use client'
import { useEffect, useRef, useState } from 'react'
import { MapPin, UsersRound } from 'lucide-react'
import { initialCounts, readCounts, type Counts } from '../lib/client-counts'

export default function UsageCounters({ submissions }: { submissions: number }) {
  const [counts, setCounts] = useState<Counts | null>()
  const first = useRef<Promise<Counts> | null>(null)
  useEffect(() => {
    let current = true
    first.current ??= initialCounts()
    const result = submissions === 0 ? first.current : first.current.then(readCounts, readCounts)
    result.then(data => { if (current) setCounts(data) })
      .catch(() => { if (current) setCounts(null) })
    return () => { current = false }
  }, [submissions])

  const value = (n?: number) => n?.toLocaleString('en-US') ?? (counts === null ? 'Unavailable' : '…')
  return <dl className="usage" aria-label="Site activity">
    <div>
      <dt><UsersRound size={19} aria-hidden="true"/>First browser visits</dt>
      <dd><strong>{value(counts?.firstVisits)}</strong>When no prior visit flag is saved</dd>
    </div>
    <div>
      <dt><MapPin size={19} aria-hidden="true"/>Addresses submitted</dt>
      <dd><strong>{value(counts?.addresses)}</strong>Includes repeat lookups</dd>
    </div>
  </dl>
}

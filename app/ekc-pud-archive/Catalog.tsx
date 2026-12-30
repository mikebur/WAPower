'use client'
import { useEffect, useState } from 'react'
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Download,
  FileText,
  Landmark,
  Leaf,
  Search,
  Users,
  X,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type catalog from '@/data/ekc-archive.json'

const base = '/ekc-pud-archive'
const icons = [Landmark, Leaf, CircleHelp, Users]
const filters = ['All', 'Pages', 'PDFs']
function date(value: string) {
  return new Date(value.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export default function Catalog({ pages, documents, missing }: typeof catalog) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [index, setIndex] = useState<Record<string, string>>({})
  const [load, setLoad] = useState('loading')
  useEffect(() => {
    const controller = new AbortController()
    fetch(base + '/search.json', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json() as Promise<Record<string, string>>
      })
      .then((data: Record<string, string>) => {
        setIndex(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, normalize(v)])))
        setLoad('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoad('failed')
      })
    return () => controller.abort()
  }, [])
  const terms = normalize(query).split(' ').filter(Boolean)
  function match(key: string, meta: string) {
    const haystack = normalize(meta + ' ' + key) + ' ' + (index[key] || '')
    return terms.every((term) => haystack.includes(term))
  }
  const visible =
    filter === 'PDFs' ? [] : pages.filter((p) => match(p.slug, p.title + ' ' + p.group + ' ' + p.captured))
  const docs = filter === 'Pages' ? [] : documents.filter((d) => match(d.file, d.title + ' ' + d.captured))
  const total = visible.length + docs.length
  const groups = Array.from(new Set(pages.map((p) => p.group)))
  return (
    <>
      <section className="ek-hero glass">
        <div className="ek-kicker">
          <Archive size={16} />
          Campaign archive · 2019 to 2022
        </div>
        <h1>East King County PUD</h1>
        <p>Explore the campaign to create a community-owned electric utility on the Eastside.</p>
        <div className="ek-search">
          <Search size={21} aria-hidden="true" />
          <Input
            type="search"
            autoComplete="off"
            spellCheck={false}
            aria-label="Search archive"
            placeholder="Search pages and PDFs"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery('')}>
              <X size={18} />
            </button>
          )}
        </div>
        <div
          className="ek-filters ek:flex ek:flex-wrap ek:items-center"
          role="group"
          aria-label="Filter by format"
        >
          {filters.map((label, i) => (
            <Button
              key={label}
              variant="ghost"
              aria-pressed={filter === label}
              onClick={() => setFilter(label)}
            >
              {label} <span>{[pages.length + documents.length, pages.length, documents.length][i]}</span>
            </Button>
          ))}
        </div>
        <div role="status" className="ek-status">
          {load === 'failed'
            ? 'Full text unavailable. Searching titles and dates.'
            : terms.length > 0 && load === 'loading'
              ? 'Searching the archive…'
              : query
                ? total + ' matching ' + (total === 1 ? 'item' : 'items')
                : ''}
        </div>
      </section>
      {!total && load !== 'loading' && (
        <div className="glass ek-empty">
          No matches.{' '}
          <button
            onClick={() => {
              setQuery('')
              setFilter('All')
            }}
          >
            Show all items
          </button>
        </div>
      )}
      <div className="ek-groups ek:grid ek:md:grid-cols-2">
        {groups.map((group, i) => {
          const rows = visible.filter((p) => p.group === group)
          const Icon = icons[i]
          return (
            rows.length > 0 && (
              <section key={group} className="glass ek-section">
                <h2>
                  <span className="ek-icon">
                    <Icon />
                  </span>
                  {group}
                </h2>
                {i === 3 && <small>Read-only campaign materials</small>}
                {rows.map((p) => (
                  <a className="ek-row" key={p.slug} href={base + '/' + p.slug}>
                    <span>{p.title}</span>
                    <small>{date(p.captured)}</small>
                    <ChevronRight size={16} />
                  </a>
                ))}
              </section>
            )
          )
        })}
      </div>
      {docs.length > 0 && (
        <section className="glass ek-section" id="documents">
          <h2>
            <span className="ek-icon">
              <BookOpen />
            </span>
            Campaign documents &amp; PDF library
          </h2>
          <p className="ek-caption">
            Capture dates are in UTC. Reading copies preserve the printed pages. Embedded links and scripts
            are inactive.
          </p>
          {docs.map((d) => {
            const url = base + '/pdfs/' + d.file
            return (
              <div key={d.file} className="ek-doc">
                <FileText size={23} aria-hidden="true" />
                <div>
                  <h3>{d.title}</h3>
                  <small>
                    {date(d.captured)} · {d.count} {d.count === 1 ? 'page' : 'pages'} ·{' '}
                    {d.size >= 1e6 ? (d.size / 1e6).toFixed(2) + ' MB' : Math.ceil(d.size / 1000) + ' KB'}
                  </small>
                </div>
                <div className="ek-doc-actions">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={'Open ' + d.title + ' in a new tab'}
                  >
                    Open <ArrowUpRight size={16} />
                  </a>
                  <a href={url} download={d.file} aria-label={'Download ' + d.title}>
                    <Download size={16} />
                    Download
                  </a>
                </div>
              </div>
            )
          })}
        </section>
      )}
      <details className="glass ek-section ek-coverage">
        <summary>Archive coverage · {missing.length} missing pages</summary>
        <p>
          The December 2022 homepage linked to these pages. Neither the Wayback Machine nor Common Crawl had a
          copy in the source collection.
        </p>
        <ul>
          {missing.map((path) => (
            <li key={path}>/{path}/</li>
          ))}
        </ul>
      </details>
    </>
  )
}

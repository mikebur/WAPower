import { createElement, type ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import { pages } from '@/data/ekc-archive.json'

type Route = { params: Promise<{ slug: string }> }
type Token = string | { tag: string; content: Token[]; id?: string; href?: string }
const root = '/ekc-pud-archive'
const tags = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'br', 'hr', 'blockquote'])

function render(nodes: Token[]): ReactNode {
  return nodes.map((node, i) => {
    if (typeof node === 'string') return node
    if (node.tag === 'missing')
      return (
        <span key={i}>
          {render(node.content)} <small className="ek-missing">(not captured in archive)</small>
        </span>
      )
    if (node.tag === 'a' && node.href?.startsWith(root + '/'))
      return (
        <a key={i} href={node.href}>
          {render(node.content)}
        </a>
      )
    if (!tags.has(node.tag)) return null
    return createElement(
      node.tag,
      { key: i, id: node.id },
      node.content.length ? render(node.content) : undefined,
    )
  })
}

export async function generateMetadata({ params }: Route) {
  const { slug } = await params
  const page = pages.find((p) => p.slug === slug)
  return { title: (page?.title || 'Page unavailable') + ' | East King County PUD Archive' }
}

export default async function Reader({ params }: Route) {
  const { slug } = await params
  const i = pages.findIndex((p) => p.slug === slug)
  if (i < 0) notFound()
  const page = pages[i]
  const prev = pages[i - 1],
    next = pages[i + 1]
  const { default: content } = await import(`../../../data/ekc-pages/${page.slug}.json`)
  return (
    <article className="glass ek-reader">
      <a className="ek-back" href={root}>
        <ArrowLeft size={17} />
        Back to Archive Index
      </a>
      <div className="ek-kicker">
        {page.group} · {i + 1} of {pages.length}
      </div>
      <h1>{page.title}</h1>
      <div className="ek-meta">
        <span>Captured {page.captured}</span>
        <a href={page.snapshot} target="_blank" rel="noopener noreferrer">
          Verify on Wayback Machine <ExternalLink size={14} />
        </a>
        <span>
          Original URL <bdi>{page.original}</bdi>
        </span>
      </div>
      <div className="ek-prose">{render(content)}</div>
      <div className="ek-pager" role="navigation" aria-label="Archived pages">
        {prev && (
          <a href={root + '/' + prev.slug}>
            <small>
              <ArrowLeft size={15} /> Previous
            </small>
            {prev.title}
          </a>
        )}
        {next && (
          <a href={root + '/' + next.slug}>
            <small>
              Next <ArrowRight size={15} />
            </small>
            {next.title}
          </a>
        )}
      </div>
    </article>
  )
}

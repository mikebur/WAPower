import { ArrowUpRight, CalendarDays, Download, FileText, Landmark, Library, MessagesSquare } from 'lucide-react'
import { urls } from '../../lib/records'
import Reader from './Reader'
import './utc.css'

export const metadata = {
  title: 'UTC links and information | WA Power Accountability',
  description: 'Read the Washington UTC’s December 17 workshop update, download the notice and follow utility reliability rules and rate cases.',
}

const notice = '/utc/u-210590-2026-12-29.pdf'
const resources = [
  [urls.notices, 'U-210590 filings and notices'],
  [urls.pbr, 'Workshop schedule and participation'],
  [urls.law, 'Annual reliability rule (WAC 480-100-398)'],
  [urls.orders, 'PSE electric rate case orders (UE-260005)'],
  [urls.rates, 'How to file a public comment'],
  [urls.divisions, 'UTC contacts by division'],
]

export default function UTC() {
  return (
    <Reader>
      <section className="glass utc-lead">
        <div>
          <p className="utc-label"><Landmark size={18} /> Washington Utilities and Transportation Commission</p>
          <h1>UTC links and information</h1>
          <p>Which power lines lose service most often? Which stay down longest? At its December 17, 2026 workshop, the UTC clarified how utilities should report both in their April 2027 filings.</p>
        </div>
        <aside aria-label="Commission notice">
          <p className="utc-label"><FileText size={18} /> U-210590 · Dec 29, 2026</p>
          <h2>Notice of Reported Metric Clarification</h2>
          <div className="utc-actions">
            <a className="primary" href={notice} target="_blank" rel="noreferrer">Open PDF <ArrowUpRight size={17} /></a>
            <a className="guide-link" href={notice} download><Download size={17} /> Download</a>
          </div>
          <small>3 pages · 387 KB · <a href="https://apiproxy.utc.wa.gov/cases/GetDocument?docID=670&amp;year=2021&amp;docketNumber=210590" target="_blank" rel="noreferrer">Original UTC filing</a></small>
        </aside>
      </section>
      <div className="utc-columns">
        <div>
          <section className="glass">
            <p className="utc-label">December 17 workshop · U-210590</p>
            <h2>What will utilities report?</h2>
            <p><strong>Repeat trouble spots.</strong> Electric utilities will list their ten worst circuits for outage frequency and their ten worst for duration, both with and without major event days. For each circuit, look for average interruptions per customer (SAIFI), average minutes without service per customer (SAIDI) and how often the circuit appeared over five years.</p>
            <p><strong>Who lost power and for how long.</strong> Utilities will break out planned and unplanned outages, show average and median outage lengths, and report public safety power shutoff minutes separately. The breakdown distinguishes communities the UTC calls “Named Communities” from other areas.</p>
            <details>
              <summary>Energy costs and local energy programs</summary>
              <p>The notice sets energy burden thresholds of 6% for electric-only or dual-fuel reporting and 3% for gas-only reporting. These percentages describe the share of income spent on energy.</p>
              <p>Utilities will also report how distributed energy resources support the grid and distinguish new enrollments from total participants, including counts for Named Communities and known low-income customers.</p>
            </details>
          </section>
          <section className="glass">
            <p className="utc-label"><MessagesSquare size={18} /> UTC staff reply · Dec 28, 2026</p>
            <h2>Who pays a UTC penalty?</h2>
            <p>UTC staff said utilities cannot recover Commission penalties from customers through rates. The December notice changes reporting requirements. It does not impose a new penalty or create an outage credit.</p>
            <p>Staff said the Commission had yet to discuss or decide whether performance-based regulation would replace existing reliability targets and reporting conditions. They pointed to a possible 2027 workshop on targets.</p>
            <p>For questions about a utility’s annual reliability report, staff directed readers to Regulatory Services or Consumer Protection. Both are listed in the <a href={urls.divisions}>UTC directory</a>.</p>
            <small>Summary of a staff response to a public comment. The formal notice is linked above.</small>
          </section>
        </div>
        <div>
          <section className="glass">
            <h2><CalendarDays /> Dates to watch</h2>
            <p className="utc-date">By January 29, 2027</p>
            <p>Staff said the UTC would post the 2027 workshop schedule and topics in the docket by this date.</p>
            <p className="utc-date">April 2027</p>
            <p>Utilities are due to file data using the clarified measures.</p>
            <p className="utc-date">2028</p>
            <p>Staff expect work on financial incentives and penalties to begin in 2028. No start date for payments was announced.</p>
          </section>
          <section className="glass">
            <h2><Library /> Official links</h2>
            <ul>
              {resources.map(([href, label]) => (
                <li key={href}><a href={href} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={17} /></a></li>
              ))}
            </ul>
          </section>
          <section className="glass">
            <h2>Get docket updates</h2>
            <p>The UTC says people who submit comments receive future notices. To join without filing a comment, ask <a href="mailto:records@utc.wa.gov">records@utc.wa.gov</a> or call <a href="tel:+13606641234">(360) 664-1234</a>.</p>
            <p>Use <strong>U-210590</strong>. Page 2 of the notice transposes two digits. The heading, page 3 and the public docket agree on U-210590.</p>
          </section>
        </div>
      </div>
    </Reader>
  )
}

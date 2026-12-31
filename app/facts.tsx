import { urls } from '../lib/records'
import { ChevronDown, ExternalLink } from 'lucide-react'
import {serviceMap,pbrURL,utcURL,energySources,publicSources} from '../lib/messages'

export function Resource({href,children}:{href:string,children:React.ReactNode}) {
  return <a className="resource" href={href} target="_blank" rel="noreferrer">{children} <ExternalLink size={14} aria-hidden/></a>
}
function Reliability(){
  return <>
    <h3>Which power lines need work first?</h3>
    <p>Ask Puget Sound Energy (PSE) to identify the circuits with the most frequent or longest outages. For each priority circuit, ask what caused the outages, what work is planned and when crews expect to finish.</p>
    <p><strong>How will we know it worked?</strong> Ask PSE to publish the number of interruptions and minutes without power per customer before and after each project. Compare those results with the promised improvement, and show major storms separately.</p>
    <p>In 2025, PSE reported <strong>178 outage minutes per customer</strong> across its electric system, above its target of less than 155. Bellevue averaged 118.9 minutes. Both averages exclude major event days, such as severe storms. Even within Bellevue, 39 of 103 circuits exceeded the system average for outage duration, frequency or both.</p>
    <div className="linkrow">
      <Resource href={publicSources.report}>PSE’s 2025 report card (PDF)</Resource>
      <Resource href="https://bellevuewa.gov/sites/default/files/media/pdf_document/2026/2025-bellevue-electrical-reliability-report.pdf#page=17">Bellevue reliability report, table 1 (PDF)</Resource>
    </div>
    <details className="energy-sources">
      <summary>What Washington already requires<ChevronDown className="chev" size={18} aria-hidden/></summary>
      <p>The Washington Utilities and Transportation Commission (UTC) oversees PSE’s rates and reliability. State rules require electric utilities under its jurisdiction to file a monitoring plan and report at least annually on problem areas, causes and planned remedies.</p>
      <p>Residents can ask the UTC to go further by seeking public project deadlines, costs and results for each priority circuit. Legislators can request oversight hearings or sponsor stronger reporting requirements.</p>
      <div className="linkrow">
        <Resource href="https://app.leg.wa.gov/WAC/default.aspx?cite=480-100-393">Monitoring plans · WAC 480-100-393</Resource>
        <Resource href="https://app.leg.wa.gov/WAC/default.aspx?cite=480-100-398">Annual reports · WAC 480-100-398</Resource>
      </div>
    </details>
    <details className="energy-sources">
      <summary>Which improvements could help?<ChevronDown className="chev" size={18} aria-hidden/></summary>
      <p>PSE identified trees and equipment failures as significant contributors to outages in 2025. The cause on a particular circuit needs local evidence. Ask the utility to compare tree maintenance, covered wire, equipment replacement and burying selected lines.</p>
      <p>PSE says nearly 60% of its electric distribution system is underground. Buried cables can wear out, and a neighborhood with underground lines can still lose power when an overhead line supplying it fails.</p>
      <p>Before customers pay for a project, ask for the alternatives, expected reduction in outages and estimated monthly bill impact. After completion, ask for actual spending and results.</p>
      <div className="linkrow"><Resource href="https://www.pse.com/en/maintaining-a-reliable-energy-system">PSE reliability projects</Resource><Resource href={publicSources.report}>Outage causes in 2025 (PDF)</Resource></div>
    </details>
  </>
}

function EnergyCosts(){
  return (
    <details className="energy-sources">
      <summary>Clean energy costs and refunds<ChevronDown className="chev" size={18} aria-hidden/></summary>
      <h3>What did PSE collect and spend?</h3>
      <p><strong>Clean Energy Implementation Tracker, Schedule 141CEI.</strong> In its 2026 rate case, PSE proposed returning about $9 million to electric customers. PSE reported collecting $2.8 million more than the tracker’s revenue target and spending about $6.1 million less than planned. These are rounded figures. The proposal does not show that customers have received the money.</p>
      <p>For operations and maintenance alone, PSE included $26.21 million in rates and reported spending $20.04 million in its 2023–25 comparison. That is $6.17 million below the amount budgeted, or about 23.5%. The difference is part of the refund calculation. The budget figure alone cannot tell us how much customers paid.</p>
      <div className="linkrow">
        <Resource href={energySources.spending}>PSE costs, SEF-14 (PDF)</Resource>
        <Resource href={energySources.refund}>Refund testimony, p. 69 (PDF)</Resource>
        <Resource href="https://www.utc.wa.gov/casedocket/2026/260005/docsets">UTC rate case documents</Resource>
      </div>
      <h3>Carbon allowances on electric bills</h3>
      <p>Washington’s Climate Commitment Act separately puts a price on emissions. PSE’s electric Schedule 111 workpapers show $68.96 million in revenue from August 2025 through September 2026 before adjustments for items such as taxes. As of September 30, 2026, PSE reported collecting <strong>$9.5 million more</strong> than its purchase expenses for 2023–25 electric allowances.</p>
      <p>For those three years, PSE revised the allowance costs used to set rates from $87.18 million to $51.14 million. The table shows the original and updated costs. The 2025 figure includes an estimate for outstanding purchases. Rounded values may differ slightly from totals.</p>
      <table aria-label="Electric allowance costs in millions of dollars">
        <thead><tr><th>Year</th><th>In rates</th><th>Updated</th></tr></thead>
        <tbody>
          <tr><th>2023</th><td>$23.87m</td><td>$23.87m</td></tr>
          <tr><th>2024</th><td>$9.38m</td><td>$7.95m</td></tr>
          <tr><th>2025</th><td>$53.92m</td><td>$19.32m</td></tr>
        </tbody>
      </table>
      <p>Lower allowance prices and lower emissions reduced the expected cost. After adjusting for revenue, interest and taxes, PSE calculated a <strong>$36.8 million refund</strong>. The UTC allowed this adjustment to take effect January 1, 2027. The refund and the September balance cover the same obligations, so adding them would double count.</p>
      <p>At 800 kWh a month, PSE estimated a $3.82 monthly reduction under this adjustment. About $2.37 comes from ending a surcharge and $1.45 from the new credit. Other rate changes can still affect the total bill.</p>
      <p><strong>Separate accounts.</strong> PSE also reported that credits to electric customers for free 2026 allowances exceeded the value used by $39.7 million as of September 30. On natural gas, collections exceeded allowance expenses by $11.8 million. Neither figure measures the 2023–25 electric refund.</p>
      <div className="linkrow">
        <Resource href={energySources.quarterly}>PSE quarterly report, p. 30</Resource>
        <Resource href="https://apiproxy.utc.wa.gov/cases/GetDocument?docID=14&amp;year=2026&amp;docketNumber=260896">Schedule 111 calculations (Excel)</Resource>
        <Resource href="https://apiproxy.utc.wa.gov/cases/GetDocument?docID=21&amp;year=2026&amp;docketNumber=260896">UTC staff review, p. 3 (PDF)</Resource>
        <Resource href="https://www.utc.wa.gov/casedocket/2026/260896">UTC decision</Resource>
        <Resource href={energySources.adjustment}>PSE rate change (PDF)</Resource>
      </div>
      <h3>What about the whole bill?</h3>
      <p>On December 15, 2026, PSE attributed about 30% of a customer’s bill to Washington’s Clean Energy Transformation Act (CETA). To estimate the law’s effect on prices, compare PSE’s spending with what it would have spent replacing aging equipment and supplying electricity without the law.</p>
      <p>For example, Condition 30 in PSE’s 2023 plan update required it to remove five projects from that calculation, including $41.36 million for accelerated substation controls. PSE could still seek approval to charge for the projects separately. This raises a question about how costs are classified. It does not establish that customers paid twice.</p>
      <div className="linkrow"><Resource href={energySources.billShare}>PSE’s 30% estimate</Resource><Resource href="https://www.pse.com/-/media/PDFs/CEIP/2023/001_BU23_Chapters_Final.pdf#page=150">PSE plan update, Condition 30 (PDF)</Resource></div>
      <p>For 2022–25 PSE estimated that CETA added $633.66 million compared with a modeled alternative that includes the social cost of emissions, or $820.46 million excluding that noncash cost. The tracker covered only part of the plan. These estimates cannot tell us how much customers paid across all rates or establish a total overcharge.</p>
      <div className="linkrow">
        <Resource href="https://irp.cdn-website.com/dc0dca78/files/uploaded/210795-PSE-2026-Clean-Energy-Compliance-Report-Final-%287-2-26%29.pdf#page=61">PSE compliance report, table 45 (PDF)</Resource>
        <Resource href="https://www.sec.gov/Archives/edgar/data/1085392/000108539226000008/psd-20251231.htm">PSE annual report, Schedule 141CEI</Resource>
      </div>
    </details>
  )
}

function StormComparison(){
  return <>
    <h3>Who pays when the power goes out?</h3>
    <p>In Great Britain, network shareholders fund compensation when operators miss guaranteed service standards. Qualifying storm payments rise every six hours after the deadline, so delays cost the company more. Customers don’t pay for those credits through their own bills.</p>
    <p>Ofgem also adjusts how much networks can earn based on the number and length of outages. In 2024–25 it reported a £9 million penalty for Northern Powergrid and a £2.1 million reward for SP Energy Networks. These figures use 2020–21 prices and were subject to a final severe-weather review.</p>
    <div className="linkrow"><Resource href={publicSources.shareholders}>Who pays, §5.64</Resource><Resource href={publicSources.funding}>Ofgem cost rules, §3.7</Resource><Resource href={publicSources.incentives}>Rewards and penalties, table 6</Resource></div>
    <p>UTC staff confirmed that utilities cannot recover Commission penalties through customer rates. Tying shareholder returns to fewer and shorter outages and requiring shareholders to fund automatic credits are separate proposals. Spending on grid repairs and upgrades warrants separate review.</p>
    <Resource href={urls.staffSummary}>UTC staff reply summarized by WAPower</Resource>
    <h3>What does a household receive?</h3>
    <table aria-label="Great Britain’s storm payments and PSE’s 120-hour guarantee">
      <thead><tr><th>Storm rules</th><th>Great Britain<br/>(Ofgem)</th><th>Washington<br/>(PSE)</th></tr></thead>
      <tbody>
      <tr><th>Threshold</th><td>24 or 48 hours, depending on storm severity</td><td>120 consecutive hours from notification or safe access, if later</td></tr>
      <tr><th>Payment</th><td>£90, then £45 per additional 6 hours</td><td>$50 bill credit</td></tr>
      <tr><th>Maximum</th><td>£2,235</td><td>$50 per qualifying outage, subject to a $1.5 million annual cap across the program</td></tr>
      <tr><th>How to get it</th><td>Automatic for qualifying storm outages. Contact the network operator if missed.</td><td>Report the outage or request a credit within 7 days of restoration.</td></tr>
      </tbody>
    </table>
    <p>PSE also has a separate $50 guarantee for eligible outages over 24 hours outside major events. Its tariff bars passing those 24-hour credit costs on to ratepayers. Washington could extend that protection to every storm credit.</p>
    <div className="linkrow"><Resource href={publicSources.ofgem}>Ofgem rules</Resource><Resource href={publicSources.results}>PSE guarantees</Resource><Resource href={publicSources.tariff}>PSE 120-hour tariff (PDF)</Resource><Resource href={publicSources.tariff+'#page=5'}>24-hour credit funding (PDF)</Resource></div>
  </>
}

function WashingtonPolicy(){
  return <>
    <h3>Where Washington can act</h3>
    <p><strong>PSE’s revised 2026 proposal.</strong> For 2027, 2028 and 2029, PSE requested overall electric rate increases of 13.5%, 3.9% and 7.0% (UE-260005). For those same years, it requested gas increases of 13.9%, 2.7% and 2.8% (UG-260006).</p>
    <p>PSE requested a 10.8% return on equity, up from 9.9%. The Washington Attorney General’s office proposed 8.17%. Check the commission’s orders for decisions on these proposals and its comment page for participation deadlines.</p>
    <div className="linkrow"><Resource href={publicSources.proposal}>Revised PSE proposal, p. 8 (PDF)</Resource><Resource href={utcURL}>UTC comment instructions</Resource><Resource href={publicSources.ag}>Attorney General’s proposal</Resource><Resource href="https://www.utc.wa.gov/casedocket/2026/260005/orders">Case orders</Resource></div>
    <p><strong>Performance-based regulation.</strong> PSE missed its annual outage duration target each year from 2020 through 2025. PSE’s 2025 report says that particular measure carried no financial penalty. For the April 2027 filings in U-210590, the UTC asked electric utilities to identify the ten worst circuits by outage frequency and separately by duration, with and without major event days. The notice did not set new penalties. Check the latest notice for filing instructions.</p>
    <div className="linkrow"><Resource href={publicSources.results}>Annual report cards</Resource><Resource href={publicSources.report}>2025 results (PDF)</Resource><Resource href={urls.metrics}>December 29 reporting notice (PDF)</Resource><Resource href={pbrURL}>Participation guidance</Resource><Resource href="https://www.utc.wa.gov/casedocket/2021/210590/docsets">UTC notices</Resource></div>
    <p><strong>Cost recovery.</strong> In December 2025 the UTC disallowed certain Colstrip costs and ordered a $6.84 million PSE refund. That decision concerned generation costs, separate from storm compensation.</p>
    <Resource href="https://www.utc.wa.gov/news/2025/state-regulators-order-puget-sound-energy-refund-over-collected-rates">UTC refund order</Resource>
    <p><strong>Where PSE operates.</strong> PSE provides electricity in parts or all of Island, King, Kitsap, Kittitas, Pierce, Skagit, Thurston and Whatcom counties. Its natural gas network serves parts of King, Kittitas, Lewis, Pierce, Snohomish and Thurston counties. Check your bill to confirm your provider for each service.</p>
    <div className="linkrow"><Resource href={serviceMap}>PSE service map (PDF)</Resource><Resource href="https://wacities.org/about-us/our-cities-and-towns/member-cities">Washington cities and towns</Resource></div>
    <p><strong>Local coordination.</strong> Ask your city, town or county which utility serves your area, what agreements apply to work on local roads and when residents can expect an update. For example, King County Ordinance 19004 covers PSE’s use of unincorporated county roads.</p>
    <Resource href={publicSources.king}>King County Ordinance 19004</Resource>
    <p><strong>Public ownership.</strong> Jefferson County Public Utility District took over local electric service from PSE on April 1, 2013. Its history illustrates another model of local control.</p>
    <Resource href="https://www.jeffpud.org/wp-content/uploads/2024/01/2023-Combined-Newsletter-File.pdf#page=8">Jefferson County PUD history (PDF)</Resource>
  </>
}

export default function Facts({comparisonFirst=false}:{comparisonFirst?:boolean}={}){
  return <div className="facts">
    <p className="eyebrow">{comparisonFirst?'Great Britain and Washington':'Preventing outages'}</p>
    {comparisonFirst&&<StormComparison/>}
    <Reliability/>
    <EnergyCosts/>
    {!comparisonFirst&&<StormComparison/>}
    <WashingtonPolicy/>
  </div>
}

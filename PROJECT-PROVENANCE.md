# How to recreate the WA Power Accountability Action Hub

[Setup and review](README.md) · [Research maintenance](docs/maintenance.md) · [Visual design history](docs/design-qa.md)

For an exact copy, check out the public source and use the lockfile. For a fresh implementation, start with the brief below, check the primary sources, then use the [reconstructed prompts](#reusable-reconstruction-prompts). A fresh implementation can differ in wording and appearance.

## What came from where

| Material | Origin and use |
| --- | --- |
| Product brief | The project owner requested a Washington address lookup, five editable civic messages and a way to connect higher utility returns to measurable reliability. The requirements below summarize those requests in new language. |
| Visual direction | Three owner-supplied references showed a desktop landing page, phone draft and desktop editor. [Design notes](docs/design-qa.md) record the review. Use [the stylesheet](app/globals.css) and [bundled artwork](public) to reproduce the public design. Earlier notes describe a four-action version. |
| Evidence | The public sources below support the figures and describe existing rules. Requests for stronger incentives, public milestones and shareholder-funded penalties are policy proposals. |
| Implementation | The first public source commit was `c1ba199`. The repository added a PR workflow and CI before the security update merged at `831360c`, the reference revision for this guide. The [application](app), [message logic](lib/messages.ts) and [tests](tests) document the resulting behavior. |
| Prompts | The system and developer prompts below were written for this guide from the public behavior and summarized requirements. They are reusable reconstructions. No original session transcript or private setup is required. |

## Product requirements

A Washington resident should be able to answer three questions before sending anything. Who can act on the problem? What change am I asking for? Which details and sources will the recipient see?

1. Match officials from an address across Washington. Offer editable street suggestions and allow manual entry of all address fields. Ask what service appears on the bill. Keep location, provider and service type separate.
2. Offer five independent actions. The UTC can review rate proposals and reliability standards. Legislators can propose protections. Local officials can coordinate work. PSE can explain which circuits need attention, what it will do, how much it expects to spend and when residents can check the results.
3. Let the sender choose a tone and subject, edit the complete message and decide what to share. Open a draft or copy it. Only the sender can send a message or mark a task complete.
4. Keep an accessible path through the five actions on a phone. Keep Instructions visible, support text resizing and high contrast, and preserve keyboard navigation and focus when dialogs close.

## Public sources and interpretation

These are historical examples from the reference revision. Before using a number in a new release, check the linked source, reporting period, units and any later order. The [record definitions](lib/records.ts) track review dates. [Supporting text](app/facts.tsx) and [drafts](lib/messages.ts) show how the app uses the records.

### Rates and participation

- [UTC orders for the PSE rate case](https://www.utc.wa.gov/casedocket/2026/260005/orders) and [case documents](https://www.utc.wa.gov/casedocket/2026/260005/docsets) cover the record for electric UE-260005 and the related gas case UG-260006. Check [UTC comment instructions](https://www.utc.wa.gov/get-help-utility-or-transportation-service/submit-comment) for the public channel and deadline.
- [Puget Energy’s revised proposal, slide 8](https://pugetenergy.com/document/2026_EEI_Financial_Conference_Puget_Energy_FINAL.pdf#page=8) lists proposed overall increases for 2027, 2028 and 2029. The electric figures were 13.5%, 3.9% and 7.0%. The gas figures were 13.9%, 2.7% and 2.8%. Keep the proposed 10.8% return on equity separate from rate increases, profit margins and individual bill estimates. Check the issued order for the outcome.
- The [performance-based regulation participation guide](https://www.utc.wa.gov/regulated-industries/utilities/energy/performance-based-regulation-pbr/timeline-and-participation) and [U-210590 notices](https://www.utc.wa.gov/casedocket/2021/210590/docsets) cover a separate proceeding. A hearing date, deadline for parties or scheduled decision does not establish a public comment window. Use Washington time and link the controlling notice. When status is uncertain, offer an inquiry.

- [WAPower’s summary of the December 28, 2026 staff reply](https://wapower.hothousesoftware.com/utc#penalties) covers Commission penalties and recovery through rates. The [December 29 notice](https://apiproxy.utc.wa.gov/cases/GetDocument?docID=670&year=2021&docketNumber=210590) covers the April 2027 reporting instructions. Neither establishes automatic outage credits or a penalty for every missed target.

### Outages, investments and compensation

- [PSE’s 2025 service quality report card](https://www.pse.com/-/media/PDFs/2774_SQI_Report_Card_2025.pdf) reports 178 outage minutes per customer against a target below 155. Compare like periods and exclusions. The system average excludes major event days and cannot describe one household’s experience. [Bellevue’s report, table 1](https://bellevuewa.gov/sites/default/files/media/pdf_document/2026/2025-bellevue-electrical-reliability-report.pdf#page=17) gives a local comparison.
- Review Washington’s [monitoring plan rule](https://app.leg.wa.gov/WAC/default.aspx?cite=480-100-393) and [annual reporting rule](https://app.leg.wa.gov/WAC/default.aspx?cite=480-100-398). Use [PSE’s improvement projects](https://www.pse.com/pages/pse-projects/current-system-improvement-projects) for project context. Ask for causes, alternatives, cost, schedule and before-and-after outage frequency and duration on each priority circuit.
- [PSE’s service guarantees](https://www.pse.com/en/pages/customer-service-guarantees) and [electric Schedule 131](https://www.pse.com/-/media/PDFs/elec_sch_131.pdf) describe different outage credits. Check eligibility, notification, safe access, exclusions and caps before quoting the 120-hour guarantee or the separate 24-hour program.
- [Ofgem’s power-cut guidance](https://www.ofgem.gov.uk/your-energy-supply/problems-your-energy-supply/check-if-you-can-get-payment-power-cut) covers Great Britain. Check thresholds and payment amounts for the relevant year. The [price control handbook, section 3.7](https://www.ofgem.gov.uk/sites/default/files/2026-06/ED2-Price-Control-Financial-Handbook-v4.0.pdf#page=15) explains cost exclusions. The [earlier consultation, section 5.64](https://www.ofgem.gov.uk/sites/default/files/docs/2020/07/ed2_ssmc_annex_1_delivering_value_for_money_services_for_customers.pdf#page=53) discusses connection standards specifically. [Table 6 of the annual report](https://www.ofgem.gov.uk/sites/default/files/2026-01/ED-annual-report-2024-2025.pdf#page=14) illustrates separate revenue incentives. These materials do not establish the impact of a Washington policy on total household bills.

### Optional clean energy evidence

Keep the following accounts separate. The draft includes this evidence only when the sender opts in.

| Record | What it supports | What to avoid |
| --- | --- | --- |
| [Schedule 141CEI exhibit SEF-14, first table](https://apiproxy.utc.wa.gov/cases/GetDocument?docID=260&year=2026&docketNumber=260005#page=2) | For 2023–25, operations and maintenance amounts included in rates were about $26.21 million. Reported spending was about $20.04 million, a difference of $6.17 million. | Treating a budget allowance as actual collections or applying the difference to all compliance costs. |
| [Schedule 141CEI testimony, printed page 69](https://apiproxy.utc.wa.gov/cases/GetDocument?docID=240&year=2026&docketNumber=260005#page=72) | PSE described about $9 million as refundable, including roughly $2.8 million above the revenue target and $6.1 million below planned costs. Figures are rounded. | Adding the exhibit difference again or implying payment has occurred. |
| [Schedule 111 filing, page 2](https://apiproxy.utc.wa.gov/cases/GetDocument?docID=3&year=2026&docketNumber=260896#page=2), [UTC staff review](https://apiproxy.utc.wa.gov/cases/GetDocument?docID=21&year=2026&docketNumber=260896) and [docket 260896](https://www.utc.wa.gov/casedocket/2026/260896) | The electric carbon allowance filing calculated a $36.8 million refund. Compare the filing, staff analysis and decision before describing implementation. | Adding an interim balance for the same obligations, mixing gas with electric accounts or equating a single adjustment with a total bill change. |

### Address and representative lookup

| Step | Public input | Boundary to preserve |
| --- | --- | --- |
| Suggest | [Washington Department of Revenue address locator](https://webgis.dor.wa.gov/arcgis/rest/services/Locators/WA_Address/GeocodeServer/suggest) | The street prefix can leave the device while typing. Allow suggestions to be turned off and the fields edited. |
| Locate | [Census Geocoder](https://geocoding.geo.census.gov/geocoder/) and [King County district layer](https://gismaps.kingcounty.gov/arcgis/rest/services/Districts/KingCo_Electoral_Districts/MapServer/1) | Use the submitted address for Census and coordinates for King County where applicable. A mailing city may differ from the governing jurisdiction. |
| Verify seats | [Active legislative directory](https://leg.wa.gov/legislators/?activeView=MemberList), [SponsorService](https://wslwebservices.leg.wa.gov/SponsorService.asmx?op=GetSponsors) and [District Finder](https://app.leg.wa.gov/districtfinder/) | Check the term, boundary year, district, chamber and member identity. Send no address to the roster services. Offer the official directory when seats disagree. |
| Check service and local offices | [PSE service map](https://www.pse.com/-/media/PDFs/1213_ServiceAreaMap.pdf), [municipal directory](https://wacities.org/about-us/our-cities-and-towns/member-cities) and [county profiles](https://mrsc.org/research-tools/county-profiles) | The map indicates possible service. Confirm with the resident’s bill. Keep official office links for places without a verified email route. |

## Reusable reconstruction prompts

Use the first block to set the project’s purpose. Supply the next blocks as implementation tasks with this source guide and the public repository. The app itself uses deterministic templates and public data. Running it requires no language model.

### Reconstructed system prompt

> Build an independent civic tool for Washington residents who want more reliable utility service. Give people control over every message. Use plain, conversational language. Separate facts from requests and link each figure to evidence a recipient can inspect. Keep higher shareholder returns conditional on verified results. Explain why shareholders should bear fines for missed targets. Evaluate infrastructure spending separately by cost, alternatives and expected improvement. Never invent personal experiences, recipients or deadlines.

### Reconstructed developer prompt for the application

> Use TypeScript, React and Vinext with a Cloudflare Worker. Build a responsive landing page with a forest backdrop, translucent panels, clear labels, accessible contrast, visible Instructions and five action cards. Provide a simple high-contrast theme and keyboard-accessible dialogs. Show progress based only on manually completed actions. Use the public design notes to guide layouts and the current five-action brief for content.
>
> Require a full name for signatures and apply the same validation from every lookup button. Offer optional street suggestions and editable street, city and ZIP fields. Resolve districts automatically through the two lookup routes. Keep verified local contacts available if legislative matching fails. Explain the external requests before entry. Keep drafts in memory and persist only completion marks. Share the public root link by text, email or copy without form data.

### Reconstructed developer prompt for correspondence and checks

> Create separate drafts for the rate case, regulatory standards, state legislation, local coordination and PSE projects. Match each request to the recipient’s authority. Distinguish gas safety from electric outages. Include the street by default for state, local and PSE drafts, with an opt-out. Use separately supplied reply details for the UTC. Offer direct inquiries when a verified comment window is unavailable.
>
> Offer concise, detailed and personal tones. When personal details are missing, ask once and allow skipping. Turn selected impacts into editable first-person wording without duplicating it or overwriting edits. Offer relevant editable subjects. Default shareholder-funded credits on and clean energy evidence off. Include the applicable source links in each draft. Preserve the entire message in the email handoff and offer separate copy controls. Never send automatically.
>
> Check a public example, an ambiguous address and a stale contact. Verify privacy, term changes, deadline handling, manual edits, long drafts and source links. Review phone and desktop layouts. Use the README to build and check the compiled Worker. Keep publication separate from local review.

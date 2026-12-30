# WA Power Accountability maintenance guide

See the [README](../README.md) for setup. The public `.openai/hosting.json` contains local binding settings only. The project uses Vinext and a Cloudflare Worker. The footer uses a D1 database. No API key, third-party analytics, background jobs or email delivery service is required.

## Run locally

Use Node 24 and the checked-in npm lockfile. Run `npm ci`, then `npm run dev`. The local server needs permission to listen on loopback. The Worker needs outbound HTTPS for Washington Department of Revenue suggestions, Census, King County and the Washington Legislature.

To check the production build and start the connected review on your computer, run these commands from the project root.

```sh
node --test --test-name-pattern='typed address|privacy:|city versus unincorporated' tests/lookup.test.mjs
node --test tests/review.test.mjs tests/terms.test.mjs
node_modules/.bin/tsc --noEmit
npm run build
node tests/built-worker.mjs
node scripts/connected-review.mjs --open
```

The connected review serves the built site and its real lookup route on your computer only. Keep the process running while reviewing. Press Control-C to stop. Enter a Washington street, mailing city, ZIP or ZIP+4 and full name. Find My Officials requires an internet connection for automatic district matching. Street address inclusion starts on for state, local and PSE drafts. UTC messages only include a mailing address supplied separately in UTC reply details. The optional standalone file made with `node scripts/offline-review.mjs WA-Power-Review.html` is limited to public examples.

Share this tool offers Text message, Email and Copy. All three use the same short invitation and a clearly marked link placeholder in the offline review. The hosted app uses the HTTPS site root and leaves out page paths, query strings, form data and drafts. On Apple devices supporting the system share sheet, select Messages there. Copy is available if the messaging or email app does not prefill the text. No recipient is preselected.

## Dependency maintenance

Use Node.js 24 for local checks and CI. Wrangler requires at least Node.js 22.19. After dependency updates, run `npm audit --package-lock-only` with development dependencies included and follow the [PR checks](../README.md#check-a-change).

Two overrides keep transitive dependencies on patched releases. The Drizzle tooling uses an older esbuild through `@esbuild-kit/core-utils`. Satori pins an older fflate in its 0.7 line. Recheck these dependencies when upgrading their parents and remove the overrides when the upstream versions pass the audit on their own.

The Node-only review server and compiled Worker checks share `scripts/node-worker.mjs`. It supplies the missing optional Cloudflare tracing export while Node imports the Worker. Cloudflare runs the original production bundle directly.

## Visual layout and controls

The interface uses a bundled forest photograph, translucent panels, responsive action cards and the existing draft editor. Reading controls change text size and contrast for the current page. The optional outage experience is in the address form. Instructions stay in the header on a phone. The offline review embeds the same photograph without requesting it from the network.

## Lookup and privacy

The Privacy link next to Find your officials and in the footer opens an on-device explanation. Address lookup is the only way to match officials. The two UTC drafts and the PSE regional inquiry can also be prepared without a lookup.

While the street field is active, pausing for 420 ms after entering a house number and part of a street (at least seven characters total) can send the prefix to `/api/suggest`. This route uses the [Washington DOR address locator](https://webgis.dor.wa.gov/arcgis/rest/services/Locators/WA_Address/GeocodeServer/suggest) by POST. Suggestions are optional, selected by the user and editable. Turn them off in Privacy for the current page. Neither names nor drafts accompany these calls. A failed suggestion request leaves all address fields usable.

Only submitting Find My Officials sends a POST to `/api/lookup`. The body includes street, mailing city and the first five ZIP digits. Common trailing apartment or suite numbers and ZIP+4 suffixes are stripped for lookup. The Worker forwards the address to the U.S. Census Geocoder, sends coordinates to King County GIS only for addresses there, and checks two public legislative directories without sending address details to either one. Responses use private, no-store. The Worker caches only the public roster and directory, for up to 15 minutes. Lookup providers may keep request logs under their own policies. The offline export replaces the network function with sample matching and blocks outgoing connections and native form submissions with its content security policy.

On PSE Lines, **Find address** has an independent suggestions switch. The form posts the same address fields to `/api/map-lookup`. Only the Census geocoder receives the submitted address from this route. It returns a county and point with private, no-store caching. No council or legislative request is needed. The map measures distance locally to feeder segments. Use the matched section’s `substation` (PSE `SubId`) directly. In the current snapshot, 52 feeder IDs have multiple station names. For example, RED-25 has both REDMOND and SAMMAMISH sections. Equally close records are displayed together, with a 1 cm tolerance for numerical ties. The separate location layer has no reliable key linking its points to PSE’s feeder records. No station coordinates or live connections are inferred. It keeps the result in memory and does not send it back to the hub. Esri can infer the viewed area from tile requests.

The browser builds drafts locally. The app stores completed checklist IDs and a shared first-visit flag in local storage. The host still receives ordinary connection metadata. External contact searches can include the city or county. Opening a draft passes it to the mail handler, and copying uses the device clipboard. These can sync independently of the site. UTC public comments become public records.

## Footer counts

The public footer displays cumulative events recorded since the counters were enabled. There is no historical backfill. The counters cannot establish how many people used the tool, how many distinct households participated or whether anyone sent email.

- **First browser visits** counts accepted visit reports. A browser that can write site data sends a bodyless POST to `/api/counts` when it lacks a completed visit flag. The request omits credentials and referrer. After confirmation, every browser records the same `wa-power-visitor-v1=1` value locally. Later visits read the totals with GET. Web Locks coordinate tabs where supported.
- **Addresses submitted** increments after either `/api/lookup` or `/api/map-lookup` validates the street, city and Washington ZIP. Repeat submissions, no matches and provider failures count. Suggestions, invalid forms and draft preparation do not. The counter receives no form fields.
- Shared browsers can represent multiple people. New devices, separate site origins, cleared storage, private sessions, automated requests or retries after lost responses can increase the count. Blocked storage, disabled JavaScript and service failures can leave visits unrecorded. The totals reflect accepted writes only.

The [schema](../db/schema.ts) permits a single row with a constant key and two integer totals. [Atomic increments](../db/counts.ts) create the row on first use. There are no per-visit records, identifiers, cookies, timestamps, IP addresses, address hashes or drafts in the counters. Ordinary provider logging policies still apply. If storage fails, the site keeps lookup and drafting available.

For [local review](../README.md#preview-the-footer-counts), use Wrangler with the local migration. For an approved release, preserve the private hosting identity, enable the `DB` binding from the public manifest and include the [migration](../drizzle/0000_usage_totals.sql). Keep the same database across releases. Never copy local test counts to production.

## Draft handoff

Every **Find my officials** button submits the same lookup form, including from an action card or its dialog. The form checks the sender’s name before making the lookup. Selecting impacts or entering a duration fills **In your own words** with the paragraph used in the draft. Senders can change the wording or add their own sentence. The wording stays on the device during lookup.

Choosing **Personal impact** without an outage duration, impact selection or written note opens an optional dialog. One detail is enough. **Use these details** updates the generated drafts for the sender in memory and leaves manual edits intact. **Skip for now** uses the personal tone without adding an experience. Closing the prompt cancels the change.

The email button includes the full visible body and subject in a single mailto link. It never sends a message. Use Copy Email Body if an external email app truncates a long draft. Senders choose a subject for each of the five emails. Action 5 uses the [PSE Major Projects team](https://www.pse.com/pages/pse-projects/current-system-improvement-projects) for infrastructure inquiries. The Customer Care form is a fallback. The list reflects the recipient, selected tone, outage experience and optional clean energy section. Each choice has its own editable wording. The full preview, clipboard and email link include the same case or local jurisdiction prefix. The app keeps edits in memory separately for each draft, service selection, tone and combination of options. Shareholder-funded credits start on. Clean energy details start off. Only the user marks a draft done. Viewing a draft or following an email link does not establish delivery.

## Reliability and customer bills

The drafts treat fines, outage credits and capital investments separately. [Ofgem’s explanation in §5.64](https://www.ofgem.gov.uk/sites/default/files/docs/2020/07/ed2_ssmc_annex_1_delivering_value_for_money_services_for_customers.pdf#page=53) and [the 2026 price control handbook in §3.7](https://www.ofgem.gov.uk/sites/default/files/2026-06/ED2-Price-Control-Financial-Handbook-v4.0.pdf#page=15) describe shareholder funding and cost exclusions. [Ofgem’s 2024–25 report, table 6](https://www.ofgem.gov.uk/sites/default/files/2026-01/ED-annual-report-2024-2025.pdf#page=14) gives separate revenue incentives in 2020–21 prices, subject to final exceptional weather adjustments. These figures do not measure the effect on total household bills.

## Washington coverage

Washington officials can be looked up statewide. The [PSE territory map](https://www.pse.com/-/media/PDFs/1213_ServiceAreaMap.pdf) is a county-level estimate. The user identifies the service on their bill. Unknown, conflicting and out-of-territory selections preserve the lookup without assuming PSE owns the local lines. Rates and project requests distinguish gas from electricity.

The [Association of Washington Cities directory](https://wacities.org/about-us/our-cities-and-towns/member-cities) supplies the municipal list in `data/territory.json`. Its 121 cities and towns include four with territory in two counties. Each is listed under both counties. Census determines whether an address is incorporated. King County uses council districts. Other PSE counties use the county council or board office. For municipal offices with an email route, `data/cities.json` links to sources and flags clerk or staff contacts. For others, the app links to the municipal website so residents can submit a separate copy.

The addresses and recorded districts in `data/review-samples.json` include public offices and libraries. They demonstrate government boundaries only. No PSE accounts are inferred. The original King County records below include council districts.

## Review notes for December 26, 2026

The U.S. Census Geocoder and King County GIS returned the following results in separate live checks. The tests replay their relevant fields against the route and compiled Worker.

| Public address | Census municipality | WA district | King County Council |
| --- | --- | --- | --- |
| 15670 NE 85th St, Redmond, WA 98052 | Redmond | 48 | 6 |
| 7040 208th Ave NE, Redmond, WA 98053 | Unincorporated, Union Hill-Novelty Hill | 45 | 3 |

## Maintaining contacts, dates and claims

The site maintainer owns the review dates in `lib/records.ts`. Before each release, when notices or officers change, and by each listed review date, recheck the linked agency sources and the relevant local contact lists. Update the underlying records and source links before moving the checked and review dates forward. The app flags old records. It does not monitor orders or refresh these dates automatically.

The legislative lookup checks the Census upper and lower district boundaries against reviewed years for the term, then matches the official active directory against GetSponsors by ID, chamber and district. The new period begins on January 11, 2027, Pacific time. Incoming names have no contact details. A missing or conflicting seat sends the user to District Finder. Review `lib/lookup.ts` when boundaries or terms change. Check local office contacts by January 11, 2027.

Check UTC notices weekly and on the scheduled decision date. The confirmed November 12, 2026 rate comment period has ended. January 27, 2027 is a scheduled decision date. Set a new `window` only from an official notice, with offset-aware opening and closing times and a verified channel. Set `final` only after reading the issued order. Verify U-210590 independently against its participation guide and latest notices. Outside a verified window, both UTC drafts request information. A Records Center inquiry does not submit an electronic filing.

Key references

- [UTC case orders](https://www.utc.wa.gov/casedocket/2026/260005/orders)
- [Washington Legislature member directory](https://leg.wa.gov/legislators/?activeView=MemberList)
- [SponsorService](https://wslwebservices.leg.wa.gov/SponsorService.asmx?op=GetSponsors)
- [King County Council](https://kingcounty.gov/en/dept/council/governance-leadership/county-council/councilmembers-districts)
- [Census Geocoder](https://geocoding.geo.census.gov/geocoder/)
- [King County Council district map service](https://gismaps.kingcounty.gov/arcgis/rest/services/Districts/KingCo_Electoral_Districts/MapServer/1)

Additional sources are linked in the app and in the city and county directories. Reconfirm the contact listings, test the integrated network calls, and review phone and desktop layouts before publication. Get owner approval before deployment.

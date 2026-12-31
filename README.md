# WA Power Accountability Action Hub

[Project sources and recreation prompts](PROJECT-PROVENANCE.md) · [Maintenance guide](docs/maintenance.md) · [MIT license](LICENSE)

Washington residents can find their elected officials and prepare emails about Puget Sound Energy (PSE) rates, outages and infrastructure. The drafts ask PSE to earn higher returns by meeting measurable reliability targets. They cite UTC staff guidance that utilities cannot recover Commission penalties through customer rates. Electric reliability requests draw on the December 2026 reporting notice and ask what utilities will do about repeat outages.

This independent civic tool works without an account. **You review, edit and send each message yourself.** The site cannot send email or confirm delivery.

## Follow the UTC

Open **UTC links and information** alongside the five actions. The [UTC section](app/utc/page.tsx) separates staff guidance from Commission notices and links to official filings and participation information. The [December 29, 2026 notice](public/utc/u-210590-2026-12-29.pdf) matches [document 670 in U-210590](https://apiproxy.utc.wa.gov/cases/GetDocument?docID=670&year=2021&docketNumber=210590). The heading and page 3 give the correct docket number. Page 2 transposes two digits.

For new updates, keep personal correspondence private, date staff guidance and check each public PDF against the official docket. Update the release checks in `tests/built-worker.mjs` when adding a notice.

## Read the East King County PUD archive

Select **EKC-PUD Archive** at the very bottom of the homepage. Search 24 campaign pages and 12 PDF documents, or browse by topic. The [archive guide](docs/ekc-pud-archive.md) explains the historical sources, missing pages and how to rebuild the collection.

## Explore PSE Lines

Choose **PSE Lines** in the header. The [map](public/pse-lines/index.html) opens in a separate tab so you keep your draft. Open **Layers** on a phone. Start with the electric service area and transmission lines, then switch on feeders, overhead lines, underground lines and vaults, easements, utility parcel candidates or substations. Use **Full area** to reset the view. Select a feature for its source and use **Next feature** where layers overlap.

- **Download KML** saves one ZIP containing eight full-detail KML files for Google Earth. Unzip the archive and open the layers you want. The build generates it from the same filtered public data as the map. It includes both transmission groups and excludes lookup points and imported files.
- **Transmission** starts with 765 PSE and King County franchise features. The second filter adds 88 orange BPA corridors. Interconnection does not prove PSE leases a line.
- **Find a feeder** accepts a circuit ID, substation or planning region. Try `RED-23`, `Redmond` or `EBD`. Choose from the matches if there is more than one. The 1,190 records contain 1,133 distinct IDs.
- **Find address** works directly on PSE Lines without a name or an officials search. Choose a street suggestion or enter the street, city and Washington ZIP yourself. Select **Find feeder and substation** to see the nearest mapped line and the source substation PSE lists for that section. **Show feeder** highlights the matching circuit record. **Back to lookup** returns to the address. Distances are approximate. Nearby lines can serve other buildings, and switching can change the supply. Only PSE can confirm your connection.
- **Find My Officials** still centers a linked map at the lookup point. Open the map before or after a successful lookup and leave the hub open. Pierce County is the only source of countywide easement polygons in this bundle. Check recorded deeds and call 811 before digging.
- **Data sources** explains the December 29, 2026 snapshot, coverage limits and original [GeoJSON and KMZ download](https://drive.google.com/file/d/1yX9cHpjpz0g90a-SF6TST1wpP44p__py/view?usp=drivesdk). The [optional statewide map](public/pse-lines/live.html) retains live HIFLD and OpenStreetMap layers, county and substation navigation, and local CSV or GeoJSON imports. That separate map contacts ArcGIS and Overpass.

**Privacy.** The lookup response has a private, no-store policy. A temporary same-origin BroadcastChannel pairs the hub and map via a random fragment cleared on opening. It carries coordinates, county and reading preferences in memory. The map keeps addresses and coordinates out of links, persistent storage and usage counters. Esri tile requests reveal the area in view. The standalone offline export omits online maps.

### Refresh the electric map

The [manifest](public/data/pse-infrastructure/manifest.json) records source and retained counts and compressed part sizes. The default pair totals 253,520 bytes. Other layers load on demand, except that centering a lookup also reads feeders and easements. Modern browsers need DecompressionStream for gzip and BroadcastChannel for lookup synchronization. Unavailable layers can be retried independently.

1. Unpack the source bundle outside the repository. Compare its manifest and `DATA_SOURCES_AND_GAPS.md` with the [coverage drawer](public/pse-lines/coverage.json). Update links, counts and caveats for the new snapshot.
2. Run `node scripts/import-grid.mjs /path/to/unpacked-bundle` against the directory containing `manifest.json` and `geojson/`. Review the diff and remove any stale parts absent from the new manifest. The importer preserves coordinates, keeps selected public fields and writes gzip GeoJSON parts. Use the original GeoJSON, since the My Maps export groups features and shortens some branches.
3. Check ownership labels. The parcel layer keeps 739 of 1,138 records with explicit PSE, Puget Sound Energy or Puget Power names. This conservative filter excludes 399 blank, ambiguous or unrelated labels, including some potentially valid King County sites. It normalizes the owner field. Parcel matches alone cannot prove ownership or easements. The easement file contains 1,308 Pierce polygons and two rights-of-way. Its actual records take precedence over the higher Pierce count in the source notes.
4. Update [map checks](tests/grid.test.mjs) after inspecting the new records. Run the checks below and open `/pse-lines/` at phone and desktop widths. Verify the toggles, red and orange transmission counts, search, lookup, popup details, contrast and text sizes. Check the browser console and confirm switching a layer back on reuses the data. The build copies Leaflet and Lucide from the locked packages.

## Choose who to contact

| Action | Recipient | What to ask for |
| --- | --- | --- |
| 1. Rates and grid investment | Washington Utilities and Transportation Commission (UTC), UE-260005 and UG-260006 | Require evidence that proposed investments improve service and justify their cost. |
| 2. Reliability standards | UTC, U-210590 | Set measurable targets and tie shareholder returns to performance. |
| 3. State legislation | Your state senator and representatives | Establish enforceable customer protections and outage credits. |
| 4. Local coordination | Your city or county | Identify recurring trouble spots and coordinate local improvements with the utility. |
| 5. Infrastructure plan | PSE | Request a project timeline, milestones and a way to track results. |

Check the [UTC rate case orders](https://www.utc.wa.gov/casedocket/2026/260005/orders) or [reliability proceeding notices](https://www.utc.wa.gov/casedocket/2021/210590/docsets) before commenting. Outside a verified public comment window, the UTC drafts ask for participation instructions. **An inquiry does not file a public comment.**

## Prepare a message

1. Enter a Washington street address, city, ZIP code and full name. You can type everything manually. To write only to the UTC, choose **Review draft** on action 1 or 2 and enter your name.
2. Check which details you want to share. State, local and PSE drafts include your street address by default. Clear the address checkbox to omit it. UTC drafts only use a mailing address you add under **UTC reply details**.
3. Select **Find My Officials**. Check the district and recipients, then choose the services on your PSE bill or leave **I’m unsure** selected.
4. Choose **Review draft** for any action. Pick a tone, describe your outage experience if you wish, and edit the subject and body. Drafts request shareholder-funded credits by default. Select **Include clean energy costs and refunds** to add figures and supporting sources.
5. Check the recipients and signature. Select **Open in Email App** and review the complete message before sending. If your mail app cuts off a long draft, copy the address, subject and body separately. **Mark as done** saves a checkmark on this device.

## Privacy

Address matching requires internet access. While you type, the suggestion service can send part of your street address to the Washington Department of Revenue. Turn off suggestions before typing in the hub’s **Privacy** settings or in the map’s **Find address** dialog. Each page has its own setting. Submitting the lookup sends your address through the site to the U.S. Census Bureau. For King County addresses, only **Find My Officials** checks coordinates with county GIS.

Names, personal stories and drafts stay in the browser during lookup. Copying or opening a draft passes that text to your clipboard or email app. Providers may log requests, and messages to public agencies may become public records. [Read how lookup and storage work](docs/maintenance.md#lookup-and-privacy).

The footer shows recorded **First browser visits** and **Addresses submitted**. A shared yes/no flag in browser storage prevents ordinary reloads from adding visits. A person using another browser or clearing site data can count again. Address submissions include repeat searches and unsuccessful matches. The counters store no personal information. [See what counts and what can be missed](docs/maintenance.md#footer-counts).

## Run locally

Use **Node.js 24 and npm 11** to match the setup tested on macOS and Linux. Local development requires no hosting account or API key. Wrangler provides local D1 storage for the optional footer counts.

1. On the repository page, choose **Code** and copy the clone URL or download and extract the source archive. If you plan to contribute, use a Git clone. To reproduce a specific revision, check out its commit before installing dependencies.
2. Open a terminal in the directory containing both `package.json` and `package-lock.json`. Run the following commands.

   ```sh
   node --version
   npm --version
   npm ci
   npm run dev
   ```

3. Open the local URL printed by the server. Try **Find My Officials** with a public facility from [the sample data](data/review-samples.json) and a fictional full name. Check that the district matches the example. Stop the server with Control-C.

[The clean install](https://docs.npmjs.com/cli/v11/commands/npm-ci/) uses the lockfile and replaces the existing dependency directory. It needs registry access or a cache containing every required package for the target platform. With a populated cache, use `npm ci --offline` to prevent registry requests. If a package is missing, repeat the install with network access. Live address lookup still needs internet access.

## Check a change

Every pull request into `main` must pass [WAPower build and tests](.github/workflows/ci.yml) against the latest `main`. Run these commands in order from the repository root to reproduce the check. Skip the install if you just completed it with the same lockfile.

```sh
npm ci
npm run typecheck
npm test
npm run build
node tests/built-worker.mjs
```

The Worker check uses recorded responses. To try the built app, choose one option below. None of these commands publishes the site.

| Goal | Command | What to expect |
| --- | --- | --- |
| Review a live lookup locally | `node scripts/connected-review.mjs` | Open the printed loopback URL. Leave the process running while you review. |
| Run the built Worker in Wrangler | `npm start` | Open the local URL Wrangler prints. Stop with Control-C. |
| Review without sending lookup requests | `node scripts/offline-review.mjs WA-Power-Review.html` | Open the generated HTML file. Only the bundled public samples work. |

### Preview the footer counts

After `npm run build`, run this migration **once per fresh local database** and start the Worker. Skip the migration if you already applied it.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_usage_totals.sql
npm start
```

Reload the page in the same browser and check that the first count stays steady. Submit a sample lookup and check the second count. The local database is separate from production. Without a working database, the footer shows **Unavailable** and lookup still works. The connected Node preview has no D1 binding. The offline export omits the counters.

## Optional isolated container preview

Start with a Linux container that has Node.js 24, npm 11, a current system CA certificate bundle and a clean copy of the repository. Install dependencies inside the container so native packages match its operating system and architecture. Allow outbound HTTPS for the registry and public lookup services. If certificate verification fails, check the container’s trust store and keep TLS verification enabled.

**Private preview.** Use a supported Docker Engine release (28.0.0 or later) with standard NAT bridge isolation and no direct routing to the container. On older releases, other devices on the same local network segment may reach ports published to localhost. If you can’t confirm these conditions, run `npm run build` and `npm start` directly on the host for a loopback-only preview.

When creating the container, [publish its port to host loopback only](https://docs.docker.com/engine/network/port-publishing/). For Docker, replace `HOST_PORT` in `-p 127.0.0.1:HOST_PORT:8787` with an unused port of your choice. Use an isolated network and avoid host networking. Run the following inside the container from the repository root.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js dev --config dist/server/wrangler.json --local --ip 0.0.0.0 --port 8787 --inspector-port 0
```

Open `http://127.0.0.1:HOST_PORT/` on the host using the port you chose. The all-interface bind belongs inside the container. For a normal workstation preview, `npm start` already binds to loopback.

Keep Docker’s default network selection unless it reports address pool exhaustion. In that case, check existing routes and Docker networks, then use a dedicated network with an unused, non-overlapping subnet. Leave networks used by other projects intact.

## Maintain the project

| Location | What to change |
| --- | --- |
| [app](app) | Page, address form, instructions, sources and styles |
| [app/api](app/api) and [lib/lookup.ts](lib/lookup.ts) | Address suggestions, district matching and contact verification |
| [lib/messages.ts](lib/messages.ts) | Email subjects, text, options and supporting links |
| [lib/records.ts](lib/records.ts) and [data](data) | Docket dates, review deadlines, official directories and sample data |
| [tests](tests) and [scripts](scripts) | Checks, builds and local review tools |

Verify new deadlines and contacts against official sources before changing review dates. See the [maintenance guide](docs/maintenance.md), [historical design checks](docs/design-qa.md) and [original starter notes](docs/vinext-starter.md).

For the research behind the drafts, interpretation limits and reusable reconstruction prompts, read [Project provenance](PROJECT-PROVENANCE.md).

## Changes and releases

The upstream GitHub repository is the source of truth. Fetch the latest `main` from the upstream repository (`origin/main` for a direct clone), commit and push changes to a topic branch, then open a pull request against `main`. Include source, tests, assets and documentation together. Describe the checks you ran and any review steps.

After review and merge, publish only from the verified merged commit with the owner's approval. Record the commit, pull request, hosted version and signed-out verification result in the release handoff. See [project instructions](AGENTS.md) for the full workflow.

## Credits

Git history records contributor credits, including ChatGPT Astra 6.3. See the [MIT license](LICENSE) and the bundled [shadcn stylesheet license](vendor/shadcn-tailwind-4.13.0.LICENSE.md).

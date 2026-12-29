# WA Power Accountability Action Hub

[Project sources and recreation prompts](PROJECT-PROVENANCE.md) · [Maintenance guide](docs/maintenance.md) · [MIT license](LICENSE)

Washington residents can find their elected officials and prepare emails about Puget Sound Energy (PSE) rates, outages and infrastructure. The drafts ask PSE to earn higher returns by meeting measurable reliability targets. They also ask shareholders to bear the cost of missed targets and fines.

This independent civic tool works without an account. **You review, edit and send each message yourself.** The site cannot send email or confirm delivery.

## Explore PSE Lines

Choose **PSE Lines** in the header to open the [grid map](public/pse-lines/index.html) in a new tab without losing a draft. Use **Territory** to jump to a county or substation. Under **Layers**, switch between Esri Light Gray, Topo and Satellite or show all utilities in the HIFLD filter. Zoom to level 10 or closer for automatic local feeder and cable scans. **Scan View** retries the current area.

The ten county boxes are approximate. OpenStreetMap coverage varies, and mapped lines can belong to other utilities. The map cannot establish which circuit serves a specific address. **Import** accepts GeoJSON, JSON and CSV locally. **Data Note** explains how to request PSE’s Hosting Capacity Heat Map.

Map requests to Esri, ArcGIS and Overpass can reveal the area in view, including after fitting an imported layer. The hub passes no form information to the map. The offline export omits this online feature.

To preview, use `npm run dev` or `npm run build` followed by `npm start`, then open `/pse-lines/`. The build creates the local map styles and copies Leaflet and Lucide from the locked packages. Edit the [directory data](public/pse-lines/data/) and HTML in source, then restart the preview to rebuild the styles.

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

Address matching requires internet access. While you type, the suggestion service can send part of your street address to the Washington Department of Revenue. Turn off suggestions in **Privacy** before typing to skip that step. Submitting the lookup sends your address through the site to the U.S. Census Bureau. For King County addresses, the site also checks coordinates with county GIS.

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

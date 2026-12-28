# WA Power Accountability Action Hub

[Open the live site](https://wapower.hothousesoftware.com/) · [Maintenance guide](docs/maintenance.md) · [MIT license](LICENSE)

Washington residents can find their elected officials and prepare emails about Puget Sound Energy (PSE) rates, outages and infrastructure. The drafts ask PSE to earn higher returns by meeting measurable reliability targets. They also ask shareholders to bear the cost of missed targets and fines.

This independent civic tool works without an account. **You review, edit and send each message yourself.** The site cannot send email or confirm delivery.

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
2. Check which details you want to share. Your street address starts on for state, local and PSE drafts. UTC drafts only use a mailing address you add under **UTC reply details**.
3. Select **Find My Officials**. Check the district and recipients, then choose the services on your PSE bill or leave **I’m unsure** selected.
4. Choose **Review draft** for any action. Pick a tone, describe your outage experience if you wish, and edit the subject and body. Shareholder-funded credits start on. **Include clean energy costs and refunds** starts off and adds supporting sources when selected.
5. Check the recipients and signature. Select **Open in Email App** and review the complete message before sending. If your mail app cuts off a long draft, copy the address, subject and body separately. **Mark as done** saves a checkmark on this device.

## Privacy

Address matching requires internet access. While you type, the suggestion service can send part of your street address to the Washington Department of Revenue. Turn off suggestions in **Privacy** before typing to skip that step. Submitting the lookup sends your address through the site to the U.S. Census Bureau. For King County addresses, the site also checks coordinates with county GIS.

Names, personal stories and drafts stay in the browser during lookup. Copying or opening a draft passes that text to your clipboard or email app. Providers may log requests, and messages to public agencies may become public records. [Read how lookup and storage work](docs/maintenance.md#lookup-and-privacy).

## Run locally

Use Git, Node.js 24 and npm. The app uses React, TypeScript, Vinext and a Cloudflare Worker. Local development needs no API key, database or hosting account.

```sh
git clone https://github.com/mikebur/WAPower.git
cd WAPower
npm ci
npm run dev
```

Open the local URL printed in your terminal. To try lookup without using your home address, enter **15670 NE 85th St, Redmond, WA 98052** (Redmond City Hall) and a test name. Stop the server with Control-C.

## Check a change

Run these commands from the repository root for focused checks of lookup, draft wording, privacy, the production build and the compiled Worker.

```sh
node --test --test-name-pattern='all five letters|personal impact|impact wording|typed address|privacy:|public comments require' tests/lookup.test.mjs tests/review.test.mjs
node_modules/.bin/tsc --noEmit
npm run build
node tests/built-worker.mjs
```

The Worker check uses recorded examples. For a live lookup after building, run `node scripts/connected-review.mjs` and open the loopback URL it prints. For a standalone review with sample addresses only, run `node scripts/offline-review.mjs WA-Power-Review.html`.

## Maintain the project

| Location | What to change |
| --- | --- |
| [app](app) | Page, address form, instructions, sources and styles |
| [app/api](app/api) and [lib/lookup.ts](lib/lookup.ts) | Address suggestions, district matching and contact verification |
| [lib/messages.ts](lib/messages.ts) | Email subjects, text, options and supporting links |
| [lib/records.ts](lib/records.ts) and [data](data) | Docket dates, review deadlines, official directories and sample data |
| [tests](tests) and [scripts](scripts) | Checks, builds and local review tools |

Verify new deadlines and contacts against official sources before changing review dates. See the [maintenance guide](docs/maintenance.md), [historical design checks](docs/design-qa.md) and [original starter notes](docs/vinext-starter.md).

The first public commit contains the application from hosted version 21. The public hosting manifest omits the production project identifier. Publishing the live site is a separate, owner-approved step.

## Changes and releases

[WAPower on GitHub](https://github.com/mikebur/WAPower) is the source of truth. Start from the latest `origin/main`, commit and push changes to a topic branch, then open a pull request against `main`. Include source, tests, assets and documentation together. Describe the checks you ran and any review steps.

After review and merge, publish only from the verified merged commit with the owner's approval. Record the commit, pull request, hosted version and signed-out verification result in the release handoff. See [project instructions](AGENTS.md) for the full workflow.

## Credits

Created by [mikebur](https://github.com/mikebur) and ChatGPT Astra 6.3. See the [MIT license](LICENSE) and the bundled [shadcn stylesheet license](vendor/shadcn-tailwind-4.13.0.LICENSE.md).

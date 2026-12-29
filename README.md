# LeadFlow 2.0

[![LeadFlow tests](https://github.com/ondercanmurat/leadflow/actions/workflows/leadflow.yml/badge.svg)](https://github.com/ondercanmurat/leadflow/actions/workflows/leadflow.yml)

A missed call and a booking form can describe the same project. LeadFlow gives a fictional landscape studio one place to see the enquiry, the assigned designer and the next appointment.

**[Try the booking desk](https://www.muratcanonder.com/demos/leadflow-2)** · [Watch the 29-second walkthrough](https://www.muratcanonder.com/demos/leadflow-2.mp4) · [Video in this repository](v2/leadflow-2.mp4)

[![LeadFlow booking calendar for a garden consultation](v2/booking.webp)](https://www.muratcanonder.com/#leadflow)

## Try it in a minute

1. Select a time, fill in the sample details and confirm. Download the calendar event or reschedule.
2. Open **Studio desk** to inspect the owner, the project brief and the reminder preview.
3. Use **Demo tools** to simulate a missed call, a slot conflict or a failed notification. Retry the preview and check the contact history.

The browser demo resets on reload. The local Node server shares a SQLite database across browser sessions and checks bookings inside a write transaction. Use fictional data only. There is no real message delivery, external CRM or calendar sync. The optional local classifier uses synthetic English examples. Its suggestions are for human review.

## Run locally

Use Node.js 26 from the repository root. No API keys or production dependencies are required.

```sh
node v2/server.js
# Open http://127.0.0.1:48765
```

The loopback server stores demo data in LeadFlowDemo/studio-v2.sqlite under the local app data directory or your home directory. For a disposable browser-only copy, run `node v2/portable.cjs` and open `dist/leadflow-2.html`.

## Verify both versions

```sh
node build.cjs
node v2/portable.cjs
node --test flow.test.js v2/intelligence.test.js v2/engine.test.js
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
node --test v2/browser.test.cjs v2/portable.test.cjs
node check.cjs
```

Tests cover duplicate contacts, competing bookings, time zones, calendar export, notification retries and the portable build. See [shared media and font licenses](assets/README.md).

---

## LeadFlow Classic

A visitor asks a landscape studio for a garden design. Who should call back? What if the form arrives twice? LeadFlow connects the customer website to a small team inbox so you can try both cases.

**[Try the interactive demo](https://www.muratcanonder.com/demos/leadflow)** · [Open full screen](https://www.muratcanonder.com/demos/leadflow) · [Watch the 24-second tour](https://www.muratcanonder.com/demos/leadflow.mp4)

[![Alder & Row garden design website with the LeadFlow demo controls](assets/preview.webp)](https://www.muratcanonder.com/demos/leadflow)

## Explore the workflow

1. Select **Run demo** to send Olivia’s fictional project request. Her enquiry goes to Amelia, the designer responsible for full gardens.
2. Open **Team alert** or **Email reply** to see the two generated messages. Move the enquiry to **Contacted**.
3. Select **New enquiry → Fill example → Send enquiry**. The same request keeps its existing owner and status. No second lead appears.
4. Change the service to **Planting design** and resubmit. The same record reopens under Henry. Search or filter the inbox and export the matching rows to CSV.

This is a portfolio concept by [Murat Önder](https://www.muratcanonder.com/). Alder & Row, the customers and their budgets are fictional. Use sample data only. The public demo runs in your browser. It sends no enquiry data to a server and delivers no emails or team messages.

## Run it locally

Open `index.html` directly for browser storage. To try the optional JSON API, run the following with Node.js 20 or newer.

```sh
node server.cjs
```

Visit [the local preview](http://127.0.0.1:48741/) on the same computer. The server binds to loopback and stores its own sample state in the local application data directory under `LeadFlowDemo`. Stop it with Ctrl+C. **Reset demo** restores four fictional contacts in the current mode.

## Tests and build

The application, business rules and portable build need no runtime packages.

```sh
node --test flow.test.js
node build.cjs
```

The build embeds the assets and fonts in `dist/LeadFlow.html`. The optional end-to-end suite covers the API and the standalone build, including 11 viewport widths, validation, replays, export and persistence.

```sh
npm install --no-save playwright
npx playwright install chromium
node check.cjs
```

Set the `CHANNEL` environment variable to `msedge` to use an installed Edge browser instead.

## Design decisions

- **One active request per email.** A trimmed, case-normalised email identifies a contact. A changed brief replaces the previous one. A studio handling multiple concurrent projects would need separate project IDs.
- **Shared rules.** The local server and browser use the same validation, routing, deduplication and CSV logic in `flow.js`.
- **Demo boundaries.** Visitors can switch between customer and staff views. For live use, separate these views with staff authentication, define consent and retention rules, and connect authorised delivery providers. Keep the sample server local.

[Watch or download the recording in this repository](assets/leadflow.mp4) · [Font licences and media notes](assets/README.md)

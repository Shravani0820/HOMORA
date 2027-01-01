# HOMORA Deployment QA Report

Date: 1 January 2027

**Status: ready to deploy, not deployed.** Local tests: 74 passed, 0 failed, 4 skipped (78 runs). The live site has not been verified.

## 1. Repository architecture

Static site, no build step and no dependencies.

| File | Role |
|---|---|
| `index1.html` | Homepage (actual entry point before this work) |
| `about1.html`, `contact1.html`, `zone-intelligence.html` | Content pages |
| `menu.1.html` | Properties; own inline CSS and JS, photos embedded as base64 (~554 KB) |
| `styles.css` | Shared CSS (not loaded by `menu.1.html`) |
| `script.js` | Menu, filters, year, demo form |
| `Homora.new` | Broken gitlink, see below |

`Homora.new` is a submodule entry with no `.gitmodules`. It points to commit `2115e31`, an earlier commit of this same repository, which contains the same files. It holds no extra application code; it looks like an accidental nested clone.

## 2. Issues discovered (audit of the untouched code)

| # | Severity | Issue |
|---|---|---|
| 1 | High | No root `index.html`, so `/` has no page |
| 2 | Medium | Broken `Homora.new` gitlink |
| 3 | Medium | Contact-page `.button-dark` CSS is unscoped and stretches buttons on Home, About and Zone |
| 4 | Low | `menu.1.html` duplicates `script.js` inline; menu `aria-label` stays "Open navigation" when open |
| 5 | Low | Contact footer hardcodes © 2026 |
| 6 | Low | Name and message accept whitespace only; phone accepts any text |
| 7 | Low | "Agrohan Greens" on Zone page, "Aarohan Greens" elsewhere |
| 8 | Low | Mobile menu does not close with Escape; Contact `<nav>` has no `aria-label`; no favicon |

Checked with no problem found: internal links and local paths, horizontal overflow (320 to 1366 px), menu open and close, filters, no `innerHTML`/`eval` in the scripts, no mixed content, page titles and descriptions. A keyword search of git history found no keys or passwords (not a full secret scan).

## 3. Issues fixed

All eight issues in the table above:

1. `index1.html` renamed to `index.html`, links updated, and `/index1.html` redirects to `/`.
2. Gitlink removed.
3. Only the layout rules of `.button-dark` were moved under `.contact-form`; colours and typography are unchanged. See `before-after-buttons.png` (before on the left, after on the right).
4. `menu.1.html` now uses `script.js`.
5. Year is set by script.
6. Whitespace-only values are rejected; phone allows 7 to 20 digits, spaces, `+ - ( )` and stays optional.
7. Spelling corrected to "Aarohan Greens".
8. Escape closes the menu, `aria-label` added, favicon made from the existing logo.

## 4. Files modified

- Renamed and edited: `index1.html` to `index.html`
- Edited: `about1.html`, `contact1.html`, `menu.1.html`, `zone-intelligence.html`, `script.js`, `styles.css`
- Added: `vercel.json`, `.vercelignore`, `.gitignore`, `favicon.png`, `tests/`
- Removed: `Homora.new`

## 5. Vercel configuration

`vercel.json` holds one permanent redirect. `.vercelignore` keeps tests and this report out of the deployment. Project settings: Framework Preset **Other**, Root Directory `./`, no build command, no output directory override.

## 6 and 7. Test results

| Test | Desktop 1366 | Tablet 768 | Mobile 390 |
|---|---|---|---|
| HOM-001 homepage loads at / | Pass | Pass | Pass |
| HOM-002 navigation links and active state | Pass | Pass | Pass |
| HOM-003 logo returns home from every page | Pass | Pass | Pass |
| HOM-004 Explore homes and featured property links | Pass | Pass | Pass |
| HOM-005 old /index1.html redirects to / | Pass | Pass | Pass |
| PROP-001 all listings render | Pass | Pass | Pass |
| PROP-002 all filter | Pass | Pass | Pass |
| PROP-003 city filter | Pass | Pass | Pass |
| PROP-004 coastal filter | Pass | Pass | Pass |
| PROP-005 country filter | Pass | Pass | Pass |
| PROP-006 listing count follows repeated filtering | Pass | Pass | Pass |
| PROP-007 empty state (test recategorises the coastal cards) | Pass | Pass | Pass |
| PROP-008 every enquiry link opens Contact | Pass | Pass | Pass |
| CONT-001 required fields, including whitespace only | Pass | Pass | Pass |
| CONT-002 email validation | Pass | Pass | Pass |
| CONT-003 demo submission sends nothing and says so | Pass | Pass | Pass |
| CONT-004 phone is optional and rejects letters | Pass | Pass | Pass |
| ZONE-001 zone page loads and scorecard link works | Pass | Pass | Pass |
| ZONE-002 four pillars and four zone categories render | Pass | Pass | Pass |
| RESP-001 no horizontal overflow (also at 320px) | Pass | Pass | Pass |
| RESP-002 menu matches the viewport | Pass | Pass | Pass |
| A11Y-001 keyboard opens menu and Escape closes it | Skip | Pass | Pass |
| NAV-001 internal links and anchors resolve; direct load and refresh | Pass | Pass | Pass |
| ASSET-001 local assets and embedded images decode | Pass | Pass | Pass |
| JS-001 no errors while loading and scrolling every page | Pass | Pass | Pass |
| EXT-001 real Unsplash photos load | Skip | Skip | Skip |

**74 passed, 0 failed, 4 skipped.**

- A11Y-001 is skipped on desktop because there is no hamburger menu there.
- EXT-001 is skipped because `images.unsplash.com` is unreachable from the test machine.
- Other tests replace Google Fonts and Unsplash with stubs, so "no errors" says nothing about those services.
- The local server applies the `vercel.json` redirect but is not Vercel.

Run: `cd tests && npm install && npx playwright install chromium && npm test`, then `npx playwright show-report`.

## 8. Failure evidence

The first run had 3 failures, all PROP-007 (one per viewport). The cause was the test: it deleted cards after `script.js` had already stored the list. The test now recategorises those cards instead. No site code was changed for this. The button defect is shown in `before-after-buttons.png`.

## 9. Remaining limitations (need the team's decision)

- **Site visit booking does not exist.** "Schedule a site visit" only opens the demo contact form. There are no date or time fields, and nothing is sent or stored.
- The README also lists search and property details; there is no text search and there are no detail pages.
- The contact form has no backend. Without JavaScript, submitting it would put the entered values in the page URL.
- `hello@findyourspace.homora` is not a deliverable address, since `.homora` is not a real domain ending.
- The address "1208, Tilak Road, India" has no city.
- Property data conflicts between cards and comparison table: Aurelia (Rooftop Pool, Clubhouse / Infinity Pool, Club), Aarohan (EV listed only on card), Sovereign (Lap Pool / Concierge).
- Tathawade appears in both Yellow and Purple zones. Wagholi areas appear under Yellow, Red and Purple; confirm this is intended.
- Photos on most pages are hotlinked from Unsplash. Check them on the live site.
- `menu.1.html` is about 550 KB because images are embedded; the logo is also repeated in each page. Moving these to files would improve caching.
- `styles.css` contains overlapping rules from separately written sections.
- Not tested: Firefox, Safari, real devices, screen readers, colour contrast, performance scores. There is no skip-to-content link.

## 10. Deployment status

Not deployed: no Vercel access or push rights were available. Target URL: https://homora-seven.vercel.app (could not be reached from here).

1. In a clean clone: `git apply --index homora-fixes.patch`
2. `git commit -m "Fix deployment and QA issues" && git push`
3. If the Vercel project is connected to the repository, the push to its production branch deploys. Otherwise run `npx vercel login`, then `npx vercel --prod`.
4. Verify: `cd tests && npm install && npx playwright install chromium && BASE_URL=https://homora-seven.vercel.app npm test`

On Windows PowerShell, set `$env:BASE_URL="https://homora-seven.vercel.app"` before `npm test`.

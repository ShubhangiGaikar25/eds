# Demo script: UDEX integration on Edge Delivery (about 16 minutes)

**Audience:** client and team · **Goal:** show how UDEX is built into the site, prove that the templates authored in DA use it, and show that pages look like SAP's own event pages, stay fast and stay locked for event owners.

---

## Demo flow at a glance

| # | Step | Key message |
|---|---|---|
| 1 | Opening | The client's three asks: SAP brand with UDEX, human-controlled design changes, owners change content only |
| 2 | The approach | Three layers: UDEX tokens, UDEX-styled blocks, real UDEX components |
| 3 | UDEX in the repo | Official UDEX packages at one version, built once, served from our own site |
| 4 | HR Connect blueprint | Template 1 rebuilt like SAP's VEP page, with the UDEX header |
| 5 | SAP NOW Germany | Template 2 rebuilt like sap.com from the same blocks; UDEX video player |
| 6 | Date picker | A UDEX form component, base for registration later |
| 7 | Proof in DA and the browser | Authors write plain content; the browser loads UDEX from our site, only when needed |
| 8 | Governance | Template, header and footer locked; UDEX version pinned |
| 9 | Close and asks | What's proven, and the 5 answers we need |

**What the demo walks through, from UDEX package to page:**

```text
UDEX team publishes            We build once                 Our site serves              DA authors write
@sapudex/web-components   ──►  tools/udex/ (Rollup)     ──►  scripts/vendor/udex/    ──►  plain content + "template"
@sapudex/design-tokens         version pinned: 2.64.0        v2.64.0/ (committed)          (Hero, Columns, Table, Side Nav…)
(npm, step 3)                  (step 3)                      (step 3)                      (step 7a)
                                                                                                  │
                                                                                                  ▼
Visitor's browser  ◄──  blocks load UDEX only where needed (header, date picker, video)  ◄──  page + template style file
(step 7b: Network and Elements tabs)          (steps 4–6)                                       (steps 4–5)
```

---

## Before the demo (checklist)

| ✔ | Check |
|---|---|
| ☐ | Open these tabs in advance (each loaded once, so they open fast): |
| | 1. HR Connect blueprint: https://exercise-demo--eds--shubhangigaikar25.aem.page/blueprints/hr-connect/home |
| | 2. SAP reference: https://testwebinars.dm.ux.sap.com/hrconnecttemplate/en_us/home.html |
| | 3. Test event (date picker): https://exercise-demo--eds--shubhangigaikar25.aem.page/events/test-event/ |
| | 4. SAP NOW Germany: https://exercise-demo--eds--shubhangigaikar25.aem.page/de/events/sap-now-ai-tour-germany/home |
| | 5. sap.com original: https://www.sap.com/germany/events/sapnowgermany.html |
| | 6. DA folder: https://da.live/#/shubhangigaikar25/eds |
| | 7. GitHub repo (branch `exercise-demo`): https://github.com/ShubhangiGaikar25/eds/tree/exercise-demo |
| ☐ | Practise opening the browser developer tools (F12) on tab 4: the **Network** and **Elements** tabs are used in step 7 |
| ☐ | Browser zoom 100%; know how to switch to phone view (developer tools → device toolbar, or resize the window) |
| ☐ | Sound on (for the video) |

---

## 1. Opening (1 min)

**Say:**
> "The client asked for three things: event pages that follow the SAP brand using UDEX, design changes that stay under human control, and event owners who can change content but not the design. I'll show how UDEX is built into the site, then prove on real pages that the templates authored in DA use it."

---

## 2. The approach in one slide (1 min)

**Say (or show the table):**

| Layer | What | Where |
|---|---|---|
| 1. UDEX tokens | SAP colours, fonts, spacing | Every page |
| 2. UDEX-styled blocks | Plain HTML that looks like UDEX, no UDEX code | Hero, speakers, agenda, sponsors… |
| 3. Real UDEX components | The actual UDEX web components | Header, date picker, video player |

> "UDEX is built once from the official package, kept in our repo and served from our own site, with nothing loaded from other sites at runtime. Components load only on the pages that need them, after the page shows, so pages stay fast."

---

## 3. How UDEX is integrated in the repo (3 min) — tab 7

**Where UDEX comes from (checked):**

| Source | URL | What we know |
|---|---|---|
| UDEX web components | https://www.npmjs.com/package/@sapudex/web-components | Published on npm by the `sapudex_core` account; links to SAP's internal UDEX repository (`github.tools.sap/sapudex/digital-design-system`); latest version 2.64.0 |
| UDEX design tokens | https://www.npmjs.com/package/@sapudex/design-tokens | Same publisher and repository; latest version 2.64.0 |
| UDEX documentation | https://udextest.z6.web.core.windows.net/v2 → *Getting Started → Web Components / Design Tokens* | Its install instructions are `npm install @sapudex/web-components` and `npm install @sapudex/design-tokens` |

"Official" means: these are the packages UDEX's own documentation tells you to install, published by the UDEX team's account. That part is checked, not assumed.

**Still open (don't present these as settled):**
- Whether SAP projects must take UDEX from **SAP's Artifactory** instead of public npm (Q-A5). The Artifactory build proposal names the token package `@udex/design-tokens`, which still needs confirming.
- **Licence:** npm states none, so hosting the files needs SAP's approval (Q-B1).
- The docs site is on a "test" address; whether it's the official documentation is open (Q-B6).

Walk through these files on GitHub, top to bottom. One sentence each is enough.

| # | File or folder | What it shows | Say |
|---|---|---|---|
| 1 | `tools/udex/package.json` | `@sapudex/web-components` and `@sapudex/design-tokens`, both pinned to **2.64.0** | "We take UDEX from the packages UDEX's own documentation tells you to install, at one fixed version. For production we'll switch to SAP's Artifactory if SAP requires it." |
| 2 | `tools/udex/rollup.config.mjs` and `tools/udex/src/` | One entry per component: config, date picker, masthead, media player | "We build only the components we use, split into small shared files." |
| 3 | `scripts/vendor/udex/v2.64.0/` | The built files (`udex-masthead.js`, `udex-media-player.js`, `udex-date-picker.js`, `chunks/`) | "The build output is committed and served from our own site. The version is in the folder name, so rollback is one change." |
| 4 | `scripts/udex.js` | The small loader blocks call: `loadUdex('udex-masthead')` | "Blocks ask for a component; the loader sets the SAP theme and the page language." |
| 5 | `head.html` | `data-ui5-config` with `sap_glow` and `defaultFontLoading: false`; the security rules (CSP) | "One setting stops UDEX loading fonts from outside; the security rules allow only our own site." |
| 6 | `styles/udex/v2.64.0/css_variables.css` and `styles/styles.css` | The full UDEX token file; the site's variables point at UDEX values | "Every colour, font size and spacing on the site comes from UDEX tokens." |
| 7 | `blocks/header/event-header.js`, `blocks/date-picker/`, `blocks/video/` | The blocks that use real UDEX components | "Three blocks use real UDEX components; everything else is plain HTML styled with tokens." |
| 8 | `templates/hr-connect/hr-connect.css`, `templates/sap-now/sap-now.css` | Template styles built only from UDEX tokens | "Each template is one style file. Two templates, same blocks." |
| 9 | `.github/workflows/check-udex.yml` | Weekly check for new UDEX versions | "A new UDEX version arrives as a change for review, never automatically." |

---

## 4. HR Connect blueprint (2 min) — tab 1 and tab 2

**Show:** tab 2 (SAP page), then tab 1 (ours), side by side if possible.

**Point out:**
- **Header = real UDEX masthead:** SAP logo, jump links (Agenda, Speakers, Sponsors, Location), Register now. Click a jump link: the page scrolls and the link is highlighted.
- Same hero, intro, agenda, speakers, sponsors and location as the SAP page, in UDEX colours and type.
- **Switch to phone width:** the header turns into the UDEX mobile menu, Register now stays visible.

**Say:**
> "This is a blueprint: 7 pages with the same names as in VEP. An event owner copies the folder, changes text and images, and gets the same design."

---

## 5. SAP NOW Germany: a second template (4 min) — tab 4 and tab 5

**Show:** tab 5 (sap.com), then tab 4 (ours).

**Point out, top to bottom:**
1. **Dark "evening" look:** one style file for the SAP NOW template, all colours from UDEX tokens. The same blocks as HR Connect, a different template.
2. **Header:** SAP logo and event name, like sap.com.
3. **Side menu:** "Germany", "Überblick", the button; stays in view while scrolling. At phone width it becomes a bar with a drop-down.
4. **Video:** click play. It's the **real UDEX media player**, streaming SAP's own video from SAP's media library, with German subtitles. It loads only when someone clicks play.
5. **Share icons** under the video: share and email.
6. **Agenda table**, speaker and topic tiles, partner logo, closing call to action.
7. **Footer:** SAP's German footer and the "Wie bewerten Sie diese Seite?" box. Click a thumb: a thank-you shows. **Say:** "In the POC the rating isn't sent anywhere; we need SAP's feedback service for that."

**Say:**
> "The authors built this page in DA from existing blocks. The look comes entirely from the template, so the next SAP NOW event only needs new content."

---

## 6. Date picker: a UDEX form component (1 min) — tab 3

**Show:** scroll to the date picker, open the calendar, pick a date.

**Say:**
> "This was our first test of real UDEX components. It works under the site's security rules and in Experience Workspace, and on German pages it shows German texts and date format. It's the building block for the registration forms later."

---

## 7. Proof: the DA templates use UDEX (2 min) — tab 6, then tab 4 with developer tools

**a) In DA (tab 6), what the author sees:**
- Open `/de/events/sap-now-ai-tour-germany/home`: only text, images and simple tables (Hero, Columns, Table, Sponsors). The page metadata says `template: sap-now`.
- Open the event's `header` page: the Header and Side Nav tables.
- **Say:** "Authors never touch UDEX. They write content and pick a template; the code turns it into UDEX."

**b) On the page (tab 4), press F12:**

| Where | What to do | What it shows |
|---|---|---|
| **Network** tab | Type `udex` in the filter box, then reload the page | `udex-config.js`, `udex-masthead.js` and shared `chunks/` files, all from **our own site** (`…aem.page/scripts/vendor/udex/v2.64.0/`), nothing from other sites |
| **Network** tab | Keep it open, scroll to the video and click play | `udex-media-player.js` appears **only now**: components load only when needed |
| **Elements** tab | Press Ctrl+F (Cmd+F on Mac) and search `udex-masthead-shell`, then `udex-media-player` | The real UDEX components in the page |
| **Elements** tab | Select the `<main>` element and look at **Styles** | `background-color: var(--udexColorGrey11 …)`: the colours are UDEX tokens, from `sap-now.css` |

**Say:**
> "Same blocks, two templates, one UDEX version, all served from our own site."

---

## 8. Governance: owners change content, not design (1 min) — tab 6

**Point out (in DA):**
- The **template** is chosen in page metadata; colours, fonts and sizes come from the template's style file, which only developers change.
- The **header and footer are locked** on event pages: header/footer settings in page metadata are ignored.
- The header content comes from the event's own `header` page (logo, name, button, side menu).
- **Upgrades:** UDEX is pinned to version 2.64.0. A new version only arrives through a reviewed change, never automatically.

**Say:**
> "Still to come: limits on section colours and layouts, an allowed-blocks list per template, and DA permissions so owners can edit only their events."

---

## 9. Close and asks (1 min)

**Say:**
> "What's proven: UDEX works on Edge Delivery, two SAP templates are rebuilt from shared blocks, and the design is locked for owners. To go further we need a few answers from you."

**Asks for the client:**
1. **Licence:** may we host the UDEX files and the SAP 72 font on our site? (Q-B1)
2. **Artifactory:** must UDEX come from SAP's Artifactory, and who gives access? (Q-A5)
3. **Templates and designer:** which templates come next, and who signs off designs and allowed colours? (Q-C1, Q-C4)
4. **DA groups:** who creates the admin and event-owner groups? (Q-E1)
5. **SAP services:** feedback service for the rating box, and whether the header needs login or search (Q-H3)

---

## If something goes wrong

| Problem | What to do |
|---|---|
| UDEX header doesn't appear | The plain header (same logo, links and button) shows instead; carry on. That's the built-in fallback |
| Video doesn't start | Mention it streams from SAP's media library; show the poster and move on |
| Network tab shows no `udex` files | Reload the page with the Network tab open (it only records while open) |
| Page looks outdated | Reload the page; the preview may still hold an older copy |

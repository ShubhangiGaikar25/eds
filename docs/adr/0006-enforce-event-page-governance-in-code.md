# 0006. Enforce event page governance in code

Date: 2026-12-16
Status: accepted

## Context

Event owners edit their own event pages in DA. The client requires that they change content and
images only: a fixed header and footer, approved templates, approved section colours and layouts,
and approved blocks per template.

DA permissions decide *which* pages someone may edit, not *what* goes on them. Publish checks only
warn unless publish rights are limited to approvers. Neither stops `background: hotpink`,
`header: off` or an unapproved block from rendering.

## Decision

The rules live in `scripts/utils/governance.js`: lists plus pure functions, nothing runs on import.
They apply on event and blueprint paths only (`/events/<event>/…`, `/blueprints/<event>/…`, with a
configured language prefix), at the point where Author Kit would otherwise act on the value:

| What | Where | Why there |
|---|---|---|
| `header` / `footer` metadata | `loadPage()`, before `loadArea` | Read once by `decorateDoc` |
| `template` metadata | `loadPage()`, before `loadArea` | Read once by `loadTemplate` |
| Blocks and variants | `decorateArea`, page body only | Before any block loads |
| Section settings and styles | `section-metadata.js` | Runs for every area: fragments and DA live preview re-runs included |

Anything not allowed is **ignored and logged with `console.warn`, in every environment**. Nothing is
rendered into the page. Telling authors what was ignored is the job of the author report panel.

The DA Library options (`npm run governance:export`) are generated **from** these lists, never the
other way round.

## Consequences

- Design rules change through reviewed pull requests, not by editing a sheet.
- Authors see no message on the page. Until the report panel exists, an ignored value is visible
  only in the console.
- `color-token-*` backgrounds, which `section-metadata.js` supports elsewhere, are rejected on event
  pages. Backgrounds are names (`grey`, `light-blue`, `navy`, `dark`) mapped to UDEX tokens, or
  images from this site.
- Section-metadata keys outside the list (`id`, `nav-label`) are left alone; the event header builds
  its jump links from them.
- An event's own header page (`<event>/header`) allows only the Header and Side Nav tables.
- An unknown template is removed with a warning, and the page is checked against
  `ANY_TEMPLATE_BLOCKS`, every block any approved template allows.
- Blocks inside fragments are not checked. `/fragments/**` is admin-only in the DA permissions.
- The Library options sheet is site-wide, so non-event pages see the same dropdowns. Only event
  paths enforce them.
- `governance.js` is a static import of `scripts.js`: about 5 KB on every page, fetched in parallel
  with `ak.js`.

## The reversals this guards against

**"Show authors the error with `config.log(msg, el)`."** It renders the red error box in the preview
and in the DA canvas. Reviewers rejected it; author feedback belongs in the report panel.

**"Clean sections in `scripts.js` before `loadArea`, like the header/footer guard."** That was the
interim guard. It sees only the page's own sections, so fragments and the DA live preview re-run
slip through.

**"An unknown template means no template."** A typo would then apply the no-template list and wipe
the page. That is why it gets `ANY_TEMPLATE_BLOCKS`.

**"Header pages are event pages like any other."** They have no template, so the no-template list
removes their Header and Side Nav tables when the page is opened directly.

**"Edit the Library options in DA."** The next export replaces them. Change `governance.js`, run
`npm run governance:export`, and the drift test keeps the two in step.

**"Load `governance.js` with a dynamic import, only on event pages."** It would add an awaited round
trip before the first paint on exactly the pages it exists for.

# Timeline

Milestones from the git history. Routine data refreshes are left out.

## August 2026: prototype to working tool

- **Aug 8: stub and prototype.** The decision engine is described in docs, the scoring spec is
  written and `prototype/net-value-model.html` ranks seed studies live in one file.
- **Aug 8: data integrity rules.** Fabricated studies found in a research pass are removed, and
  per-study source URLs become mandatory ([DATA-INTEGRITY.md](../DATA-INTEGRITY.md)).
- **Aug 8: washout added to the model.** Clinics enforce a gap between drug studies, so the model
  gets a `washout_days` field, a screening question and a stacking rule.
- **Aug 8: personal data scrubbed** from the working tree; the planning folder is untracked.
- **Aug 8: the app.** Next.js 15 and shadcn/ui scaffold, ranked table and profile panel, stack
  suggester, sorting and filters, add-a-study-by-URL, any home city with real distances, a daily
  scheduled refresh and the community corrections pipeline.
- **Aug 9: honest data.** The scraper reads eligibility from detail pages, misleading example
  coverage data is removed, real per-study links land for more networks, and a disclaimer page
  ships.
- **Aug 9: tools hub.** The app mounts at `tools.mdostal.com/study-tracker`, with About and
  Resources pages and a light/dark theme.
- **Aug 9 to 10: application tracking.** The apply, chase, screen, enroll, paid pipeline, call-log
  write-back and a "Do today" queue ([APPLICATION-TRACKING.md](../APPLICATION-TRACKING.md)).
- **Aug 10 to 12: profile fixes.** The medical profile becomes fully editable, BMI is derived from
  height and weight, and an age-floor eligibility gap is fixed.
- **Aug 12 to 14: project site.** The first GitHub Pages site, icons, social cards and the
  support section.

## December 2026: polish and docs

- **Dec 18: UI overhaul ([PR #3](https://github.com/mdostal/medical-study-tracker/pull/3)).**
  Rankings workspace, brand system and logo, and a rebuilt landing page, measured over three review
  passes.
- **Dec 19: motion ([PR #4](https://github.com/mdostal/medical-study-tracker/pull/4)).** Theme
  toggle with a ripple, section navigation, below-fold reveal and a 404 page.
- **Dec 19: docs site.** These docs, built with mkdocs-material and redeployed on every push to
  `main`.

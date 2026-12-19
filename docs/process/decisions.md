# Decision log

The architecture calls that shaped the tool, newest context first. Where a decision overrides
older wording in the [product requirements](../REQUIREMENTS.md), this log wins.

## Rank by what you keep, not by headline pay

**Decision:** the ranking is driven by net cash kept, cash velocity (net per 30 days until paid) and
downtime rate (net per day of life committed), behind hard eligibility and feasibility gates.

**Why:** "up to $" pay is the number every listing site sorts by, and it misleads. A $30k study that
settles six months out is worse bridge cash than a $15k study that pays at the end of the month.
The full algorithm is in [How scoring works](../SCORING.md).

## No accounts, no auth, no backend

**Decision:** every visitor's profile, weights and pipeline state live in their own browser
(`localStorage`). Sharing a ranking view uses a link that carries the profile in the URL fragment, so
it never reaches a server.

**Why:** keep the tool free, cheap to run and small. The original spec called for Supabase auth with
row-level security and a multi-tenant shell; a Clerk-based plan was scoped after that. Both were
dropped, because saving settings and sharing a search do not need an account system, and no
account system means no personal data held anywhere.

## The engine stays pure

**Decision:** `lib/scoring.ts` imports nothing from the browser or the framework. Persistence sits
behind a thin adapter (`lib/profile-store.ts`).

**Why:** the same engine runs in Server and Client Components and in tests, and the storage choice
can change without touching the math.

## No personal data in the repo

**Decision:** no real person's name, biometrics or circumstances anywhere in the repo, including field
names and seed data. The shipped profile is generic and editable. The owner's own defaults live in a
gitignored `.local/` folder. The childcare-network idea ships as anonymized, city-level example data.

**Why:** the project started as a private tool and early drafts hard-coded personal details. They
were scrubbed (for example, a field named after a family member became `childcare_available`) before
the repo went public. The same reasoning keeps the internal planning folder `.pHive/` out of git.

## Data must be verifiable, never asserted

**Decision:** every study needs a real per-study source URL and a `verified_by` value. Listings are
pulled with a headless browser and a cache-busting parameter. Studies without a resolvable page
ship as leads with a phone number, never with a pay figure.

**Why:** an early research pass "verified" several high-paying studies that did not exist. The
incident and the rules it produced are in [Data integrity](../DATA-INTEGRITY.md).

## Community corrections without a login

**Decision:** visitors report wrong data through a no-login form that files a GitHub issue. A
scheduled job computes consensus across independent reports and updates
`data/community-corrections.json`. No owner approval step.

**Why:** listings change faster than one person can check them, and a correction only locks in when
independent reports agree.

## Mounted under the tools hub

**Decision:** the app is served at `tools.mdostal.com/study-tracker` through Next.js `basePath`. The
project site (landing page plus these docs) is on GitHub Pages.

**Why:** one home for the owner's free tools, while the project's own site stays with its repo.

## A tracked brand system

**Decision:** brand tokens, the brand guide and the logo record live in `brand/`. A script generates
the CSS variables used by the app, the landing page and these docs.

**Why:** one source of truth for colour and type across three surfaces. It is tracked in `brand/`,
not in the planning folder, because the planning folder is never tracked.

## Docs: mkdocs-material, not Astro Starlight

**Decision:** these docs are built with mkdocs-material, themed with the brand tokens, and published
under `/guide/` next to the hand-built landing page.

**Why:** the docs are a handful of Markdown specs. The public showcase is already the landing page,
so the docs need to be readable, searchable and on-brand, not a second marketing site. mkdocs
builds them in seconds with one pinned Python package and no change to the app's npm dependencies.
Starlight would add an Astro toolchain to a Next.js repo for little gain here. Revisit if the docs
grow into tutorials with interactive components.

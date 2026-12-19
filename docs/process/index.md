# How this project is built

This section tells the design story: what the tool is for, which calls shaped it and how it got
from a single-file prototype to a public tool. It is curated on purpose. Day-to-day planning churn
stays out.

## Planning and review

Work is planned and built with an agent team (Hive) and reviewed as pull requests on GitHub. Each
piece of work starts as a story with acceptance criteria, lands on its own branch and merges into
`main` once review and tests pass. Larger UI work is measured before and after: the UI overhaul
in [PR #3](https://github.com/mdostal/medical-study-tracker/pull/3) ran three passes of automated
crawl, contrast and complexity checks plus a 30-persona review panel, and the PR records the
numbers.

## What gets published, and what does not

The planning workspace (`.pHive/`: epics, stories, design discussions and HTML sidecars) is **not
published and not tracked in git**. That is deliberate. This repo is public, and early planning
notes quoted personal circumstances that were later scrubbed from the code and docs (see the
[decision log](decisions.md#no-personal-data-in-the-repo)). Harness bookkeeping can quote old
identifiers word for word, so `.gitignore` excludes the whole folder.

What it produced is published here instead, rewritten for a public reader:

- the [decision log](decisions.md), with the reasoning behind each architecture call;
- the [timeline](timeline.md) of milestones;
- the product [requirements](../REQUIREMENTS.md), [scoring spec](../SCORING.md) and
  [data integrity rules](../DATA-INTEGRITY.md), which are the specs the code is built against.

## Where things live

| What | Where |
|---|---|
| Scoring engine (pure, framework-free) | `lib/scoring.ts`, specified by [How scoring works](../SCORING.md) |
| App (Next.js 15, App Router) | `app/`, `components/` |
| Seed data and network directory | `data/` |
| Brand system and design tokens | `brand/` (`tokens.json` generates `app/brand.css` and `docs/brand.css`) |
| Project landing page | `docs/index.html` (static) |
| These docs | `docs/*.md`, built with mkdocs-material (`mkdocs.yml`) |
| Scheduled data jobs | `.github/workflows/daily-study-refresh.yml`, `aggregate-corrections.yml` |

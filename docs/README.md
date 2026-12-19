# Medical Study Tracker docs

Medical Study Tracker ranks paid Phase 1 and healthy-volunteer clinical trials by **what you would
keep and how soon you would get it**, not by the "up to $" headline. It is free, open source and
needs no account: your profile and pipeline stay in your own browser.

[Open the tracker :material-open-in-new:](https://tools.mdostal.com/study-tracker){ .md-button .md-button--primary }
[Project home](https://mdostal.github.io/medical-study-tracker/){ .md-button }

!!! warning "Not medical or financial advice"
    Pay is always "up to" and must be reconfirmed with the study site. Read the
    [disclaimer](https://tools.mdostal.com/study-tracker/disclaimer) before relying on any number.

## Using the tracker

- **[How scoring works](SCORING.md)**: net cash kept, cash velocity, downtime rate and the
  feasibility and eligibility gates. This is the spec `lib/scoring.ts` implements.
- **[Screening call script](SCREENING-CALL-SCRIPT.md)**: the five questions to ask every site,
  including the one that matters most (when do you actually get paid).
- **[Application tracking](APPLICATION-TRACKING.md)**: the apply, chase, screen, enroll, paid
  pipeline.

## Data

- **[Data sources](DATA-SOURCES.md)**: the national CRO network directory and how each listing is
  pulled.
- **[Data integrity](DATA-INTEGRITY.md)**: the rules that keep fabricated or stale studies out.

## Process / Design

- **[How this project is built](process/index.md)**: planning, review and what gets published.
- **[Decision log](process/decisions.md)**: the architecture calls and why they were made.
- **[Timeline](process/timeline.md)**: the project's milestones, from prototype to public tool.
- **[Product requirements](REQUIREMENTS.md)**: the original spec (some sections superseded; see the
  decision log).

## Run it locally

```sh
npm install
npm run dev     # http://localhost:3000/study-tracker
npm run test    # vitest
```

Preview these docs with `pip install -r requirements-docs.txt && mkdocs serve`.

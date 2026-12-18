"use client";

import { useEffect, useMemo, useState } from "react";
import type { Study } from "@/lib/types";
import { loadUserStudies } from "@/lib/profile-store";
import { ChasePipelineTable } from "@/components/chase-pipeline-table";
import { DoTodayQueue } from "@/components/do-today-queue";
import studiesSeed from "@/data/studies.seed.json";

// docs/APPLICATION-TRACKING.md "UI" section: "Lives alongside the ranked
// net-value table (same studies, two lenses: should I? vs where is it?)".
// Same real, public seed data as app/page.tsx (data/studies.seed.json) plus
// this visitor's own "add study by URL" entries (lib/profile-store.ts) --
// the exact same study universe the ranked table works from, so a study
// tracked here is always the same record shown there.
const STUDIES = studiesSeed.studies as unknown as Study[];

export default function ChasePage() {
  const [userStudies, setUserStudies] = useState<Study[]>([]);

  useEffect(() => {
    setUserStudies(loadUserStudies());
  }, []);

  const allStudies = useMemo(() => [...STUDIES, ...userStudies], [userStudies]);

  return (
    <main className="shell tracker pipeline space-y-6">
      <header className="space-y-2">
        <h1>Applications</h1>
        <p className="text-muted-foreground">Track follow-ups and log screening details in this browser. Tracking here does not apply to a study.</p>
      </header>
      <DoTodayQueue studies={allStudies} />
      <ChasePipelineTable studies={allStudies} />
    </main>
  );
}

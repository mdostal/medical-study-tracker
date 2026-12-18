"use client";

import { useState } from "react";
import type { ScoredStudy } from "@/lib/types";
import { suggestStack, DEFAULT_WASHOUT_DAYS, type StackSuggestion } from "@/lib/stack-suggester";
import { fmtUSD } from "@/lib/format";
import { isSafeHttpUrl } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function DayRange({ start, end }: { start: number; end: number }) {
  return (
    <span className="font-mono text-[0.8125rem] tabular-nums text-muted-foreground">
      day {start}–{end}
    </span>
  );
}

function StudyLink({ study }: {study: ScoredStudy}) {
  const url = isSafeHttpUrl(study.source_url) ? study.source_url : study.apply_url;
  if (!isSafeHttpUrl(url)) return <strong>{study.id}</strong>;
  return <a className="font-medium underline" href={url} target="_blank" rel="noreferrer">{study.id}</a>;
}

function ScheduleView({ schedule }: { schedule: NonNullable<StackSuggestion["schedule"]> }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 font-mono text-[0.8125rem] text-muted-foreground">
        <span>
          <b className="text-foreground">{fmtUSD(schedule.total_net_cash)}</b> combined net
        </span>
        <span aria-hidden>·</span>
        <span>
          <b className="text-foreground">{schedule.total_downtime_days}</b> total downtime days
        </span>
        <span aria-hidden>·</span>
        <span>
          ~<b className="text-foreground">{schedule.total_calendar_days}</b> calendar days end to end
        </span>
      </div>

      <ol className="space-y-2">
        {schedule.legs.map((leg, i) => (
          <li
            key={leg.study.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2"
          >
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-[0.8125rem]">
                {i + 1}
              </Badge>
              <StudyLink study={leg.study}/>
              <span className="font-mono text-[0.8125rem] text-muted-foreground">
                {leg.study.network} · {leg.study.city}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[0.8125rem] font-bold tabular-nums text-primary">
                {fmtUSD(leg.study.net_cash)}
              </span>
              <DayRange start={leg.start_day} end={leg.end_day} />
            </div>
            {leg.washout_after_days > 0 && (
              <div className="w-full border-t border-dashed pt-1.5 font-mono text-[0.8125rem] text-[var(--warning)]">
                then wait {leg.washout_after_days}d washout before the next study&apos;s first
                dosing day
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function StackSuggesterPanel({ eligible }: { eligible: ScoredStudy[] }) {
  const [targetInput, setTargetInput] = useState("30000");
  const [plan, setPlan] = useState<{studies: ScoredStudy[]; result: StackSuggestion} | null>(null);
  const result = plan?.studies === eligible ? plan.result : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetInput);
    if (!Number.isFinite(target) || target <= 0) return;
    setPlan({studies: eligible, result: suggestStack(eligible, target)});
  };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <p>Find a combination of studies with low downtime for a net cash target.
        This estimate uses sequential stays with a default {DEFAULT_WASHOUT_DAYS}-day washout.
        Confirm dates, safety and required gaps with each site before making plans.</p>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="stack-target"
            className="font-mono text-[0.8125rem] uppercase tracking-wide text-muted-foreground"
          >
            Cash target
          </Label>
          <div className="flex items-center gap-1">
            <span className="font-mono text-sm text-muted-foreground">$</span>
            <Input
              id="stack-target"
              type="number"
              min={1}
              value={targetInput}
              onChange={(e) => {setTargetInput(e.target.value);setPlan(null);}}
              className="w-32 font-mono tabular-nums"
            />
          </div>
        </div>
        <Button type="submit" size="sm" className="font-mono text-[0.8125rem]">
          Find a sequence
        </Button>
      </form>

      {result && (
        <div role="status" className="pt-1">
          {result.found && result.schedule ? (
            <ScheduleView schedule={result.schedule} />
          ) : (
            <p className="rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              {result.reason}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

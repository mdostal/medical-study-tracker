"use client";

import { useState } from "react";
import type { Study } from "@/lib/types";
import type { PullStudyResponse } from "@/app/api/pull-study/route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

// "Referral inbox: add a study by URL" (story: add-study-by-url). A visitor
// pastes a study URL; app/api/pull-study/route.ts attempts a same-origin
// server-side pre-fill for a known network (data/networks.json), or this
// form falls back to blank manual entry — either way the visitor confirms
// or edits every field before anything is added. Confirming calls
// `onAdd`, which the parent (app/page.tsx) persists via
// lib/profile-store.ts's addUserStudy — this component never touches
// localStorage itself and never sends the confirmed study anywhere but the
// parent's in-memory state + that same-origin localStorage write.

type Draft = {
  network: string;
  city: string;
  state: string;
  pay_gross: string;
  currency: "USD" | "CAD";
  age_min: string;
  age_max: string;
  bmi_min: string;
  bmi_max: string;
  nights: string;
  visits: string;
  sex: "M/F" | "male" | "female";
  smoker: "non" | "any" | "smoker-only";
  notes: string;
};

const BLANK_DRAFT: Draft = {
  network: "",
  city: "",
  state: "",
  pay_gross: "",
  currency: "USD",
  age_min: "18",
  age_max: "99",
  bmi_min: "",
  bmi_max: "",
  nights: "",
  visits: "",
  sex: "M/F",
  smoker: "any",
  notes: "",
};

function numOrNull(v: string): number | null {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) ? n : null;
}

function makeStudyId(network: string, url: string): string {
  const base = (network || "study").replace(/\s+/g, "-").toLowerCase();
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  void url;
  return `user-${base}-${suffix}`;
}

export function AddStudyForm({ onAdd }: { onAdd: (study: Study) => void }) {
  const [url, setUrl] = useState("");
  const [looking, setLooking] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<Draft>(BLANK_DRAFT);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  async function lookUp() {
    setLookupMessage(null);
    setAddedMessage(null);
    if (!url.trim()) {
      setLookupMessage("Paste a study URL first, or skip straight to manual entry below.");
      setShowForm(true);
      return;
    }
    setLooking(true);
    try {
      const res = await fetch("/study-tracker/api/pull-study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = (await res.json()) as PullStudyResponse;
      setLookupMessage(
        data.message ??
          (data.prefill ? "Pre-filled from the study page — check every field below." : null),
      );
      if (data.prefill) {
        setDraft((d) => ({
          ...d,
          pay_gross: data.prefill!.pay_gross != null ? String(data.prefill!.pay_gross) : d.pay_gross,
          age_min: String(data.prefill!.age_min),
          age_max: String(data.prefill!.age_max),
          bmi_min: data.prefill!.bmi_min != null ? String(data.prefill!.bmi_min) : d.bmi_min,
          bmi_max: data.prefill!.bmi_max != null ? String(data.prefill!.bmi_max) : d.bmi_max,
          nights:
            data.prefill!.stays && data.prefill!.stays.length
              ? String(data.prefill!.stays.reduce((a, b) => a + b, 0))
              : d.nights,
          visits: data.prefill!.visits != null ? String(data.prefill!.visits) : d.visits,
          notes: data.prefill!.title ?? d.notes,
        }));
      }
    } catch {
      setLookupMessage("Lookup failed — fill in the details manually below.");
    } finally {
      setLooking(false);
      setShowForm(true);
    }
  }

  function reset() {
    setUrl("");
    setDraft(BLANK_DRAFT);
    setLookupMessage(null);
    setShowForm(false);
  }

  function confirmAdd() {
    const pay_gross = numOrNull(draft.pay_gross) ?? 0;
    const study: Study = {
      id: makeStudyId(draft.network, url),
      network: draft.network.trim() || "Unverified (user-added)",
      city: draft.city.trim(),
      state: draft.state.trim(),
      hub: "",
      pay_gross,
      currency: draft.currency,
      payout: { type: "unknown", settle_days: null },
      stays: numOrNull(draft.nights) != null ? [numOrNull(draft.nights)!] : null,
      visits: numOrNull(draft.visits),
      bmi_min: numOrNull(draft.bmi_min),
      bmi_max: numOrNull(draft.bmi_max),
      age_min: numOrNull(draft.age_min) ?? 18,
      age_max: numOrNull(draft.age_max) ?? 99,
      sex: draft.sex,
      smoker: draft.smoker,
      special_pop: null,
      status: "enrolling",
      source_url: url.trim() || undefined,
      notes: draft.notes.trim() || undefined,
      user_added: true,
    };
    onAdd(study);
    setAddedMessage(`Added "${study.network}" to your list — it only lives in your own browser.`);
    reset();

  }

  return (
    <div className="space-y-4">
      <p>Look up a public listing or enter details manually. Lookup sends the URL to our server. Leave out personal referral codes and private links.</p>

      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-[min(100%,240px)] flex-1 flex-col gap-1">
          <Label htmlFor="listing-url" className="font-mono text-[0.8125rem] uppercase tracking-wide text-muted-foreground">
            Study URL
          </Label>
          <Input
            type="url" id="listing-url"
            placeholder="https://example-network.com/studies/123"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <Button size="sm" onClick={lookUp} disabled={looking} className="font-mono text-[0.8125rem]">
          {looking ? "looking up…" : "look up"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setAddedMessage(null); setShowForm(true); }}
          className="font-mono text-[0.8125rem]"
        >
          skip to manual entry
        </Button>
      </div>

      {lookupMessage && <p role="status" className="text-xs text-muted-foreground">{lookupMessage}</p>}
      {addedMessage && <p role="status" className="text-xs text-primary">{addedMessage}</p>}

      {showForm && (
        <div className="space-y-3 border-t pt-3">
          <p className="text-[0.8125rem] text-muted-foreground">
            Confirm or edit every field — nothing is added until you click &quot;add to my
            list&quot;, and it&apos;s never sent to a server or shared with other visitors.
          </p>
          <div className="flex flex-wrap gap-3">
            <FormField label="Network / source name">
              <Input aria-label="Network / source name"
                value={draft.network}
                onChange={(e) => set("network", e.target.value)}
                placeholder="e.g. Friend's CRO"
                className="w-48"
              />
            </FormField>
            <FormField label="City">
              <Input aria-label="City" value={draft.city} onChange={(e) => set("city", e.target.value)} className="w-32" />
            </FormField>
            <FormField label="State">
              <Input aria-label="State" value={draft.state} onChange={(e) => set("state", e.target.value)} className="w-20" />
            </FormField>
            <FormField label="Pay (up to)">
              <Input aria-label="Pay (up to)"
                type="number"
                value={draft.pay_gross}
                onChange={(e) => set("pay_gross", e.target.value)}
                className="w-28 font-mono tabular-nums"
              />
            </FormField>
            <FormField label="Currency">
              <ToggleGroup aria-label="Currency"
                value={[draft.currency]}
                onValueChange={(v) => {
                  const next = v[0] as Draft["currency"] | undefined;
                  if (next) set("currency", next);
                }}
                variant="outline"
                size="sm"
                className="flex-wrap"
              >
                <ToggleGroupItem value="USD" className="font-mono text-[0.8125rem]">
                  USD
                </ToggleGroupItem>
                <ToggleGroupItem value="CAD" className="font-mono text-[0.8125rem]">
                  CAD
                </ToggleGroupItem>
              </ToggleGroup>
            </FormField>
            <FormField label="Age min">
              <Input aria-label="Age min"
                type="number"
                value={draft.age_min}
                onChange={(e) => set("age_min", e.target.value)}
                className="w-16 font-mono tabular-nums"
              />
            </FormField>
            <FormField label="Age max">
              <Input aria-label="Age max"
                type="number"
                value={draft.age_max}
                onChange={(e) => set("age_max", e.target.value)}
                className="w-16 font-mono tabular-nums"
              />
            </FormField>
            <FormField label="BMI min">
              <Input aria-label="BMI min"
                type="number"
                value={draft.bmi_min}
                onChange={(e) => set("bmi_min", e.target.value)}
                className="w-16 font-mono tabular-nums"
                placeholder="?"
              />
            </FormField>
            <FormField label="BMI max">
              <Input aria-label="BMI max"
                type="number"
                value={draft.bmi_max}
                onChange={(e) => set("bmi_max", e.target.value)}
                className="w-16 font-mono tabular-nums"
                placeholder="?"
              />
            </FormField>
            <FormField label="Nights (stay)">
              <Input aria-label="Nights (stay)"
                type="number"
                value={draft.nights}
                onChange={(e) => set("nights", e.target.value)}
                className="w-20 font-mono tabular-nums"
                placeholder="?"
              />
            </FormField>
            <FormField label="Follow-up visits">
              <Input aria-label="Follow-up visits"
                type="number"
                value={draft.visits}
                onChange={(e) => set("visits", e.target.value)}
                className="w-20 font-mono tabular-nums"
                placeholder="?"
              />
            </FormField>
            <FormField label="Sex">
              <ToggleGroup aria-label="Sex"
                value={[draft.sex]}
                onValueChange={(v) => {
                  const next = v[0] as Draft["sex"] | undefined;
                  if (next) set("sex", next);
                }}
                variant="outline"
                size="sm"
                className="flex-wrap"
              >
                <ToggleGroupItem value="M/F" className="font-mono text-[0.8125rem]">
                  M/F
                </ToggleGroupItem>
                <ToggleGroupItem value="male" className="font-mono text-[0.8125rem]">
                  M only
                </ToggleGroupItem>
                <ToggleGroupItem value="female" className="font-mono text-[0.8125rem]">
                  F only
                </ToggleGroupItem>
              </ToggleGroup>
            </FormField>
            <FormField label="Smoker">
              <ToggleGroup aria-label="Smoker"
                value={[draft.smoker]}
                onValueChange={(v) => {
                  const next = v[0] as Draft["smoker"] | undefined;
                  if (next) set("smoker", next);
                }}
                variant="outline"
                size="sm"
                className="flex-wrap"
              >
                <ToggleGroupItem value="non" className="font-mono text-[0.8125rem]">
                  non
                </ToggleGroupItem>
                <ToggleGroupItem value="any" className="font-mono text-[0.8125rem]">
                  any
                </ToggleGroupItem>
                <ToggleGroupItem value="smoker-only" className="font-mono text-[0.8125rem]">
                  smoker-only
                </ToggleGroupItem>
              </ToggleGroup>
            </FormField>
            <FormField label="Notes">
              <Input aria-label="Notes"
                value={draft.notes}
                onChange={(e) => set("notes", e.target.value)}
                className="w-56"
              />
            </FormField>
          </div>

          <Button size="sm" onClick={confirmAdd} className="font-mono text-[0.8125rem]">
            add to my list
          </Button>
        </div>
      )}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="font-mono text-[0.8125rem] uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

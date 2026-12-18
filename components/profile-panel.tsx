"use client";

import { computeBmi, DEFAULT_PROFILE, type Assumptions, type Profile } from "@/lib/types";
import { findUsCity, US_CITIES } from "@/lib/us-cities";
import { Input } from "@/components/ui/input";

import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { SORT_OPTIONS, type SortKey } from "@/components/ranked-table";
import { cn } from "@/lib/utils";

/** Field-by-field compare, not deep-equal on `conditions` (order-insensitive, matches app/page.tsx's badge logic). */
export function isDefaultProfile(p: Profile): boolean {
  return (
    p.height_in === DEFAULT_PROFILE.height_in &&
    p.weight_lb === DEFAULT_PROFILE.weight_lb &&
    p.weight_swing_lb === DEFAULT_PROFILE.weight_swing_lb &&
    p.sex === DEFAULT_PROFILE.sex &&
    p.age === DEFAULT_PROFILE.age &&
    p.smoker === DEFAULT_PROFILE.smoker &&
    (p.conditions?.length ?? 0) === 0
  );
}

// story: configurable-backup-care-coverage — the fictional example hubs
// this panel used to display read-only ("free coverage: SLC, SA") are gone
// (data/friend-childcare-map.json's backup_care_available ships permanently
// empty now, see that file's header comment). BackupCareHubInfo below is
// now just "a selectable hub" — every hub in the static map, not a
// pre-curated free-coverage list — and this panel lets the visitor mark
// which of THEIR OWN hubs have free coverage, never implying any hub does
// by default.

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-1">
      <legend className="text-sm font-medium text-foreground">
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

// A selectable hub (city) from data/friend-childcare-map.json's static
// `hubs` list — just a name/code pair, no free-coverage claim attached.
// Used both as the full list of options the visitor can pick from
// (availableBackupCareHubs) and the shape of what app/page.tsx renders.
export interface BackupCareHubInfo {
  hub: string;
  city: string;
}

const HOME_BASE_DATALIST_ID = "mst-home-base-cities";

export function ProfilePanel({
  profile,
  onProfileChange,
  assumptions,
  onChange,
  sortKey,
  onSortKeyChange,
  onReset,
  availableBackupCareHubs = [],
  backupCareHubs = [],
  onBackupCareHubsChange,
}: {
  // story: editable-profile — the visitor's own BMI/weight/sex/age/smoker,
  // which drives eligibility gating in lib/scoring.ts's isEligible (bmi_min/
  // max, sex-only, smoker-only studies). Was previously hardcoded to the
  // same example values for every visitor with no way to change them.
  profile: Profile;
  onProfileChange: (next: Profile) => void;
  assumptions: Assumptions;
  onChange: (next: Assumptions) => void;
  sortKey: SortKey;
  onSortKeyChange: (key: SortKey) => void;
  onReset: () => void;
  // Every hub the visitor could pick from (data/friend-childcare-map.json's
  // hubs — not backup_care_available, which is always empty in the shipped
  // file).
  availableBackupCareHubs?: BackupCareHubInfo[];
  // story: configurable-backup-care-coverage — hub codes THIS visitor has
  // marked as their own free coverage. Defaults to [] — a fresh visitor
  // sees every checkbox unmarked and every study shows the paid rate, never
  // "free coverage", until they explicitly select one.
  backupCareHubs?: string[];
  onBackupCareHubsChange?: (next: string[]) => void;
}) {
  const setProfile = <K extends keyof Profile>(key: K, value: Profile[K]) =>
    onProfileChange({ ...profile, [key]: value });

  // Height and weight are the only two numbers that determine BMI (see
  // lib/types.ts's computeBmi) -- there is no direct BMI input anywhere in
  // this panel, so every height/weight edit recomputes and stores bmi in
  // the same patch, keeping the three fields impossible to desync.
  const setHeightWeight = (patch: { height_in?: number; weight_lb?: number }) => {
    const height_in = patch.height_in ?? profile.height_in;
    const weight_lb = patch.weight_lb ?? profile.weight_lb;
    onProfileChange({ ...profile, height_in, weight_lb, bmi: computeBmi(weight_lb, height_in) });
  };

  const set = <K extends keyof Assumptions>(key: K, value: Assumptions[K]) =>
    onChange({ ...assumptions, [key]: value });

  // Any city works — a plain typed name (free string, no computed
  // distance/travel-cost estimate falls back to flight_cost) or a match
  // against the typeahead dataset (a {city, lat, lng} shape, which lets
  // lib/scoring.ts's drivable() compute a real distance). Blank = no home
  // base set at all; every study still shows, travel cost conservatively
  // assumes a flight for every trip.
  const homeBaseText =
    typeof assumptions.home_base === "string"
      ? assumptions.home_base
      : (assumptions.home_base?.city ?? "");

  const handleHomeBaseChange = (value: string) => {
    if (!value.trim()) {
      set("home_base", null);
      return;
    }
    const match = findUsCity(value);
    set("home_base", match ?? value);
  };

  const usingExample = isDefaultProfile(profile);

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex flex-wrap items-end gap-5 rounded-xl border p-4",
          usingExample
            ? "border-amber-600/40 bg-amber-500/[0.06]"
            : "border-emerald-600/30 bg-emerald-500/[0.04]",
        )}
      >
        <div className="w-full">
          <p
            className={cn(
              "text-sm font-semibold uppercase tracking-wide",
              usingExample
                ? "text-[var(--warning)]"
                : "text-primary",
            )}
          >
            {usingExample
              ? "Using the example profile — edit it below"
              : "Your profile"}
          </p>
          <p className="mt-0.5 max-w-[70ch] text-[0.8125rem] text-muted-foreground">
            {usingExample
              ? "Use the example to explore or enter your details to check published criteria."
              : "Matches use these details. Reset restores the example and clears your cost settings."}
          </p>
        </div>

        <Field label="Height">
          <div className="flex items-center gap-1">
            <Input
              type="number"
              step={1}
              min={1}
              max={8}
              value={Math.floor(profile.height_in / 12)}
              onChange={(e) => {
                const feet = Number(e.target.value) || 0;
                const inches = profile.height_in % 12;
                setHeightWeight({ height_in: feet * 12 + inches });
              }}
              className="w-14 font-mono tabular-nums"
              aria-label="Height (feet)"
            />
            <span className="text-xs text-muted-foreground">ft</span>
            <Input
              type="number"
              step={1}
              min={0}
              max={11}
              value={profile.height_in % 12}
              onChange={(e) => {
                const inches = Number(e.target.value) || 0;
                const feet = Math.floor(profile.height_in / 12);
                setHeightWeight({ height_in: feet * 12 + inches });
              }}
              className="w-14 font-mono tabular-nums"
              aria-label="Height (inches)"
            />
            <span className="text-xs text-muted-foreground">in</span>
          </div>
        </Field>

        <Field label="Weight (lb)">
          <Input
            aria-label="Weight (lb)"
            type="number"
            step={1}
            min={50}
            value={profile.weight_lb}
            onChange={(e) => setHeightWeight({ weight_lb: Number(e.target.value) || 0 })}
            className="w-24 font-mono tabular-nums"
          />
        </Field>

        {/* Optional: "how many lb would you actually gain or lose for the
            right study" -- widens bmi_min/bmi_max/min_weight_lb gates in
            lib/scoring.ts's isEligible to anything reachable within
            [weight_lb - swing, weight_lb + swing], not just your current
            number. 0 by default -- eligibility is byte-for-byte identical to
            not having this field at all until it's touched. Studies that
            only qualify via the swing show an amber "within your ± swing"
            badge below instead of the green "within your current BMI" one
            (components/ranked-table.tsx). */}
        <Field label="Weight range (± lb)">
          <Input
            aria-label="Weight range (± lb)"
            type="number"
            step={1}
            min={0}
            value={profile.weight_swing_lb}
            onChange={(e) => setProfile("weight_swing_lb", Math.max(0, Number(e.target.value) || 0))}
            placeholder="0"
            className="w-20 font-mono tabular-nums"
          />
        </Field>

        {/* BMI is always derived from height + weight (lib/types.ts's
            computeBmi) -- nobody knows their own BMI off the top of their
            head, so there is no input for it, only this read-only display. */}
        <Field label="BMI (calculated)">
          <div className="flex h-8 w-16 items-center rounded-lg border border-dashed border-input bg-muted/40 px-2 text-sm tabular-nums text-muted-foreground">
            {profile.bmi || "—"}
          </div>
        </Field>

        <Field label="Sex">
          <ToggleGroup
            aria-label="Sex"
            value={[profile.sex]}
            onValueChange={(v) => {
              const next = v[0] as Profile["sex"] | undefined;
              if (next) setProfile("sex", next);
            }}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="male" className="text-sm">
              male
            </ToggleGroupItem>
            <ToggleGroupItem
              value="female"
              className="text-sm"
            >
              female
            </ToggleGroupItem>
          </ToggleGroup>
        </Field>

        <Field label="Age (optional)">
          <Input
            aria-label="Age (optional)"
            type="number"
            step={1}
            min={18}
            value={profile.age ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              setProfile(
                "age",
                raw === "" ? undefined : Number(raw) || undefined,
              );
            }}
            placeholder="e.g. 32"
            className="w-20 font-mono tabular-nums"
          />
        </Field>

        <Field label="Smoker?">
          <Toggle
            aria-label="Smoker?"
            pressed={Boolean(profile.smoker)}
            onPressedChange={(pressed) => setProfile("smoker", pressed)}
            variant="outline"
            size="sm"
            className="text-sm"
          >
            {profile.smoker ? "yes" : "no"}
          </Toggle>
        </Field>

        {/* Profile.conditions exists specifically so a study gated on
            special_pop="high_cholesterol_required" (lib/scoring.ts's
            isEligible) can check it against something real instead of
            unconditionally blocking every visitor regardless of the truth. */}
        <Field label="Documented high cholesterol?">
          <Toggle
            aria-label="Documented high cholesterol?"
            pressed={Boolean(profile.conditions?.includes("high_cholesterol"))}
            onPressedChange={(pressed) => {
              const conditions = new Set(profile.conditions ?? []);
              if (pressed) conditions.add("high_cholesterol");
              else conditions.delete("high_cholesterol");
              setProfile("conditions", Array.from(conditions));
            }}
            variant="outline"
            size="sm"
            className="text-sm"
          >
            {profile.conditions?.includes("high_cholesterol") ? "yes" : "no"}
          </Toggle>
        </Field>
      </div>

      <details className="profile-group" open>
        <summary>Travel</summary>
        <div className="group-body">
        <Field label="Home base (any city, optional)">
          <Input
            aria-label="Home base (any city, optional)"
            list={HOME_BASE_DATALIST_ID}
            type="text"
            placeholder="e.g. Seattle, WA — blank lists every study"
            value={homeBaseText}
            onChange={(e) => handleHomeBaseChange(e.target.value)}
            className="w-52 text-sm"
          />
          <datalist id={HOME_BASE_DATALIST_ID}>
            {US_CITIES.map((c) => (
              <option key={c.city} value={c.city} />
            ))}
          </datalist>
        </Field>

        <Field label="Max nights away">
          <Input aria-label="Max nights away" type="number" min={0} value={assumptions.max_away_nights}
            onChange={(e) => set("max_away_nights", Math.max(0, Number(e.target.value)))} className="w-24" />
        </Field>
        <Field label="Flight $/trip">
          <Input
            aria-label="Flight $/trip"
            type="number"
            step={25}
            value={assumptions.flight_cost}
            onChange={(e) => set("flight_cost", Number(e.target.value) || 0)}
            className="w-24 font-mono tabular-nums"
          />
        </Field>

        <Field label="Drive $/trip">
          <Input
            aria-label="Drive $/trip"
            type="number"
            step={10}
            value={assumptions.drive_cost}
            onChange={(e) => set("drive_cost", Number(e.target.value) || 0)}
            className="w-24 font-mono tabular-nums"
          />
        </Field>

        </div>
      </details>
      <details className="profile-group" open>
        <summary>Backup care</summary>
        <div className="group-body">
        <Field label="Free care up to (nights)">
          <Input
            aria-label="Free care up to (nights)"
            type="number"
            step={1}
            value={assumptions.friend_threshold_nights}
            onChange={(e) =>
              set("friend_threshold_nights", Number(e.target.value) || 0)
            }
            className="w-20 font-mono tabular-nums"
          />
        </Field>

        <Field label="Dependents needing care?">
          <Toggle
            aria-label="Dependents needing care?"
            pressed={assumptions.has_dependents_needing_care}
            onPressedChange={(pressed) =>
              set("has_dependents_needing_care", pressed)
            }
            variant="outline"
            size="sm"
            className="text-sm"
          >
            {assumptions.has_dependents_needing_care ? "yes" : "no"}
          </Toggle>
        </Field>

        {/* Only shown once the visitor says they have dependents (kids, pets,
          elder care, etc.) needing coverage while away — a single visitor
          with no dependents never sees any of this and pays $0, per
          story: generalize-profile-inputs. */}
        {assumptions.has_dependents_needing_care && (
          <>
            <Field label="Backup care $/night">
              <Input
            aria-label="Backup care $/night"
                type="number"
                step={25}
                value={assumptions.backup_care_rate_per_night}
                onChange={(e) =>
                  set("backup_care_rate_per_night", Number(e.target.value) || 0)
                }
                className="w-24 font-mono tabular-nums"
              />
            </Field>

            {availableBackupCareHubs.length > 0 && (
              <Field label="Cities with free backup care">
                <ToggleGroup
            aria-label="Cities with free backup care"
                  multiple
                  value={backupCareHubs}
                  onValueChange={(next) => onBackupCareHubsChange?.(next)}
                  variant="outline"
                  size="sm"
                  className="w-full max-w-md flex-wrap"
                >
                  {availableBackupCareHubs.map((h) => (
                    <ToggleGroupItem
                      key={h.hub}
                      value={h.hub}
                      className="text-sm"
                    >
                      {h.city}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <p className="max-w-xs text-[0.8125rem] leading-snug text-muted-foreground">
                  This is your own input, not a fact about any clinic or city —
                  mark a city only if you personally have a friend, family
                  member, or partner who could cover backup care there. Nothing
                  is marked by default.
                </p>
              </Field>
            )}
          </>
        )}

        </div>
      </details>
      <details className="profile-group">
        <summary>Ranking priorities <span>Advanced</span></summary>
        <div className="group-body">
        <Field label="Weight: net cash">
          <div className="flex w-28 items-center gap-2">
            <Slider
            aria-label="Weight: net cash"
              min={0}
              max={100}
              step={5}
              value={Math.round(assumptions.w_net * 100)}
              onValueChange={(v) => set("w_net", (v as number) / 100)}
            />
            <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">
              {Math.round(assumptions.w_net * 100)}%
            </span>
          </div>
        </Field>

        <Field label="Weight: velocity">
          <div className="flex w-28 items-center gap-2">
            <Slider
            aria-label="Weight: velocity"
              min={0}
              max={100}
              step={5}
              value={Math.round(assumptions.w_velocity * 100)}
              onValueChange={(v) => set("w_velocity", (v as number) / 100)}
            />
            <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">
              {Math.round(assumptions.w_velocity * 100)}%
            </span>
          </div>
        </Field>

        <Field label="Weight: downtime">
          <div className="flex w-28 items-center gap-2">
            <Slider
            aria-label="Weight: downtime"
              min={0}
              max={100}
              step={5}
              value={Math.round(assumptions.w_downtime * 100)}
              onValueChange={(v) => set("w_downtime", (v as number) / 100)}
            />
            <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">
              {Math.round(assumptions.w_downtime * 100)}%
            </span>
          </div>
        </Field>

        <Field label="Sort by">
          <ToggleGroup
            aria-label="Sort by"
            value={[sortKey]}
            onValueChange={(v) => {
              const next = v[0] as SortKey | undefined;
              if (next) onSortKeyChange(next);
            }}
            variant="outline"
            size="sm"
            className="flex-wrap"
          >
            {SORT_OPTIONS.map((opt) => (
              <ToggleGroupItem
                key={opt.key}
                value={opt.key}
                className="text-sm"
              >
                {opt.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {if (window.confirm("Reset profile, costs, care coverage and ranking settings to the example?")) onReset();}}
          className="text-sm"
        >
          Reset to example
        </Button>
        </div>
      </details>
    </div>
  );
}

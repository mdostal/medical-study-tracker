"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import type { PersistedState } from "@/lib/types";
import { profileLink } from "@/lib/share-link";
import { ToolDialog } from "./tool-dialog";

export function ShareButton({ state }: { state: PersistedState }) {
  const [copied, setCopied] = useState(false);
  async function handleShare() {
    const url = profileLink(window.location.origin + window.location.pathname, state);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this private link", url);
    }
  }

  return (
    <ToolDialog title="Share your ranking settings?" trigger={<><Share2 /> Share</>}>
      <div className="space-y-4">
        <p>Anyone with this link can read your health profile, home base, care settings, weights and ranking order. The link is readable and may remain in browser history.</p>
        <p>Personal listings, application records and call notes stay on this device. Only send the link to someone you trust.</p>
        <button className="action primary" onClick={handleShare} aria-live="polite">
          {copied ? <><Check /> Link copied</> : "Copy private link"}
        </button>
      </div>
    </ToolDialog>
  );
}

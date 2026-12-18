"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export function ToolDialog({ title, trigger, children, primary = false }: {
  title: string;
  trigger: ReactNode;
  children: ReactNode;
  primary?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const label = useId();
  const [visited, setVisited] = useState(false);
  return (
    <>
      <button type="button" className={primary ? "action primary" : "action"} aria-haspopup="dialog"
        onClick={() => {setVisited(true);dialog.current?.showModal();}}>{trigger}</button>
      <dialog ref={dialog} className="tool-dialog" aria-labelledby={label}>
        <header>
          <h2 id={label}>{title}</h2>
          <button type="button" className="action" onClick={() => dialog.current?.close()}>
            Done <X size={16} aria-hidden />
          </button>
        </header>
        {visited && children}
      </dialog>
    </>
  );
}

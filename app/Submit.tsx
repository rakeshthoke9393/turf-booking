"use client";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// A form button that says "Please wait" and cannot be tapped twice.
export default function Submit({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending}>{pending ? "Please wait…" : children}</button>;
}

// ON/OFF switch. A tap sends the form it is in.
export function Switch({ on, label }: { on: boolean; label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={`switch ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label} disabled={pending}><i />{on ? "ON" : "OFF"}</button>;
}

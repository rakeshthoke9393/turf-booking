"use client";
import { useLinkStatus } from "next/link";

// Inside a <Link>: shows that the tap worked while the next screen loads.
export default function Pending() {
  const { pending } = useLinkStatus();
  return <i className={`pending ${pending ? "show" : ""}`} aria-hidden="true" />;
}

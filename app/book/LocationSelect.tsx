"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

// Changing the location updates the list at once, and is remembered for next time.
export default function LocationSelect({ places, value }: { places: string[]; value: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="card" aria-busy={pending}>
      <label htmlFor="location">Your location</label>
      <select id="location" key={value} defaultValue={value} disabled={pending} onChange={(e) => {
        const place = e.target.value;
        document.cookie = `location=${encodeURIComponent(place)}; path=/; max-age=31536000; samesite=lax`;
        start(() => router.replace(`/book?area=${encodeURIComponent(place)}`));
      }}>
        <option value="">All locations</option>
        {places.map((p) => <option key={p} value={p}>{p}</option>)}
      </select>
    </div>
  );
}

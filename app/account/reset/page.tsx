import Link from "next/link";
import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
import { MIN_PASSWORD } from "@/lib/password.mjs";
import { customerForReset } from "@/lib/password-reset";
import { resetPassword } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "New password", robots: "noindex", referrer: "no-referrer" as const };

// Opened from the WhatsApp link.
export default async function Reset({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (sp.done) {
    return (
      <>
        <Header title="New password" />
        <div className="card">
          <h2>Password changed</h2>
          <p>Open the Turf Booking app and log in with your new password, or log in here.</p>
          <Link className="btn big" href="/account/login">Log in</Link>
        </div>
      </>
    );
  }
  const c = await customerForReset(sp.t);
  if (!c) {
    return (
      <>
        <Header title="New password" />
        <div className="card">
          <h2>This link does not work any more</h2>
          <p>It is too old or was already used.</p>
          <Link className="btn big" href="/account/forgot">Ask for a new link</Link>
        </div>
      </>
    );
  }
  return (
    <>
      <Header title="New password" />
      <form action={resetPassword} className="card">
        {sp.error && <p className="error" role="alert">{sp.error}</p>}
        <p>For {c.name}, {c.phone}</p>
        <input type="hidden" name="t" value={sp.t} />
        <input type="hidden" name="username" value={c.phone} autoComplete="username" />
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" required minLength={MIN_PASSWORD} maxLength={200} autoComplete="new-password" placeholder={`At least ${MIN_PASSWORD} letters or numbers`} />
        <label htmlFor="again">Type it again</label>
        <input id="again" name="again" type="password" required maxLength={200} autoComplete="new-password" />
        <Submit className="big">Save new password</Submit>
      </form>
    </>
  );
}

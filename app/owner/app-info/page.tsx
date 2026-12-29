import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
import { getAppInfo } from "@/lib/app-info";
import { isOwner } from "@/lib/owner-auth";
import { saveInfo } from "../actions";
import Login from "../Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "App info", robots: "noindex" };

export default async function Info({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  const i = await getAppInfo();
  return (
    <>
      <Header title="Help contact for players" back="/owner/more" />
      <form action={saveInfo} className="card">
        {sp.saved && <p className="ok">Saved.</p>}
        {sp.error && <p className="error" role="alert">{sp.error}</p>}
        <p className="muted">Players see this when they need help. Google Play also needs a working email.</p>
        <label htmlFor="business">Business name (same as in Play Console)</label><input id="business" name="business" maxLength={80} defaultValue={i.business} />
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required maxLength={120} defaultValue={i.email} />
        <label htmlFor="phone">Phone (optional)</label><input id="phone" name="phone" inputMode="tel" defaultValue={i.phone} />
        <Submit className="big">Save</Submit>
      </form>
    </>
  );
}

import { getAppInfo } from "@/lib/app-info";
import { isOwner } from "@/lib/owner-auth";
import { saveInfo } from "../actions";
import Login from "../Login";
import Nav from "../Nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "App info", robots: "noindex" };

export default async function Info({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  const i = await getAppInfo();
  return (
    <>
      <Nav on="app-info" />
      <h1>App info</h1>
      <form action={saveInfo} className="card">
        {sp.saved && <p className="ok">Saved.</p>}
        {sp.error && <p className="error">{sp.error}</p>}
        <p className="muted">Everyone can see these on the <a href="/privacy">privacy policy</a> and <a href="/delete-account">account deletion</a> pages. Google Play needs a working contact.</p>
        <label htmlFor="business">Business or developer name (same as in Play Console)</label><input id="business" name="business" maxLength={80} defaultValue={i.business} />
        <label htmlFor="email">Support email</label><input id="email" name="email" type="email" required maxLength={120} defaultValue={i.email} />
        <label htmlFor="phone">Support phone (optional)</label><input id="phone" name="phone" inputMode="tel" defaultValue={i.phone} />
        <button type="submit">Save</button>
      </form>
    </>
  );
}

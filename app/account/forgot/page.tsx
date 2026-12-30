import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
import { getAppInfo } from "@/lib/app-info";
import { listTurfs } from "@/lib/db";
import { authUrl, safeNext } from "@/lib/password.mjs";
import { askReset } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Forgot password" };

export default async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next, "/book");
  const back = authUrl("login", next);
  if (sp.sent) {
    const phone = (await getAppInfo()).phone || (await listTurfs({ activeOnly: true }))[0]?.owner_phone;
    const text = "Hi, I forgot my BookMyTurf password. Please send me the link to make a new one.";
    return (
      <>
        <Header title="Forgot password" back={back} />
        <div className="card">
          <h2>Request sent</h2>
          <p>If this number has an account, the turf will send you a link on WhatsApp. Tap it to make a new password.</p>
          {phone && <a className="btn big" href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`}>Remind the turf on WhatsApp</a>}
          {phone && <a className="btn big outline" href={`tel:${phone}`}>Call the turf</a>}
        </div>
      </>
    );
  }
  return (
    <>
      <Header title="Forgot password" back={back} />
      <form action={askReset} className="card">
        {sp.error && <p className="error" role="alert">{sp.error}</p>}
        <p>Enter the mobile number of your account. The turf will send you a link on WhatsApp to make a new password.</p>
        <input type="hidden" name="next" value={next} />
        <label htmlFor="phone">Mobile number</label>
        <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="10 digits" />
        <Submit className="big">Ask for a new password</Submit>
      </form>
    </>
  );
}

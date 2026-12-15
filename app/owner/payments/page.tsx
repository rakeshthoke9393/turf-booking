import { headers } from "next/headers";
import { isOwner } from "@/lib/owner-auth";
import { onlineReady, paymentSettings } from "@/lib/payments";
import { savePayments } from "../actions";
import Login from "../Login";
import Nav from "../Nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payments", robots: "noindex" };

export default async function Payments({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  const s = await paymentSettings();
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "your-site";
  const webhookUrl = `https://${host}/api/razorpay/webhook`;
  const ready = onlineReady(s);

  return (
    <>
      <Nav on="payments" />
      <h1>Payments</h1>
      {sp.saved && <p className="ok">Saved.</p>}
      {!ready && s.mode !== "at_turf" && <p className="error">Online payment is on, but the Razorpay keys are missing. Teams will see &quot;Pay at the turf&quot; until you add them.</p>}
      <form action={savePayments} className="card">
        <label>How teams pay</label>
        <label className="radio"><input type="radio" name="mode" value="at_turf" defaultChecked={s.mode === "at_turf"} /> Pay at the turf only</label>
        <label className="radio"><input type="radio" name="mode" value="both" defaultChecked={s.mode === "both"} /> Team chooses: online or at the turf</label>
        <label className="radio"><input type="radio" name="mode" value="online" defaultChecked={s.mode === "online"} /> Online only (UPI, card, net banking)</label>

        <h2>Razorpay</h2>
        <p className="muted">From Razorpay Dashboard → Account &amp; Settings → API Keys. Test keys start with rzp_test_ and take no real money.</p>
        <label htmlFor="razorpay_key_id">Key ID</label>
        <input id="razorpay_key_id" name="razorpay_key_id" defaultValue={s.razorpay_key_id} placeholder="rzp_live_…" />
        <label htmlFor="razorpay_key_secret">Key secret {s.razorpay_key_secret && <span className="muted">(saved, leave empty to keep)</span>}</label>
        <input id="razorpay_key_secret" name="razorpay_key_secret" type="password" autoComplete="off" />
        <label htmlFor="razorpay_webhook_secret">Webhook secret {s.razorpay_webhook_secret && <span className="muted">(saved, leave empty to keep)</span>}</label>
        <input id="razorpay_webhook_secret" name="razorpay_webhook_secret" type="password" autoComplete="off" />
        <p className="muted">In Razorpay → Webhooks, add <code>{webhookUrl}</code> with the event <b>order.paid</b> and the same webhook secret. This confirms a booking even if the team closes the app right after paying.</p>
        <label className="radio"><input type="checkbox" name="clear_keys" /> Remove saved secrets</label>
        <button type="submit">Save</button>
      </form>
      <p className="muted">Status: {ready ? "✅ Online payment ready" : "Pay at turf (no Razorpay keys)"}</p>
    </>
  );
}

import Submit from "@/app/Submit";
import { Header, OwnerNav, RowLink } from "@/app/ui";
import { getAppInfo } from "@/lib/app-info";
import { isOwner } from "@/lib/owner-auth";
import { paymentChoices, paymentSettings } from "@/lib/payments";
import { logout } from "../actions";
import Login from "../Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "More", robots: "noindex" };

export default async function More() {
  if (!(await isOwner())) return <Login />;
  const [settings, info] = await Promise.all([paymentSettings(), getAppInfo()]);
  const choices = paymentChoices(settings);
  return (
    <>
      <Header title="More" />
      <RowLink href="/owner/payments" title="How players pay" note={choices.length > 1 ? "Online or at the turf" : choices[0] === "online" ? "Online only" : "At the turf"} />
      <RowLink href="/owner/app-info" title="Help contact for players" note={info.email || "Not filled yet. Google Play needs this."} />
      <RowLink href="/owner/login-details" title="My ID and password" />
      <RowLink href="/book" title="See the player side" />
      <form action={logout}><Submit className="secondary big">Log out</Submit></form>
      <OwnerNav on="more" />
    </>
  );
}

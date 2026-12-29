import { Header } from "@/app/ui";

export const metadata = { title: "Forgot owner password", robots: "noindex" };

// Changing OWNER_PASSWORD in Vercel replaces the owner login saved in the panel, so only someone with Vercel access can reset it.
export default function OwnerForgot() {
  return (
    <>
      <Header title="Forgot owner password" back="/owner" />
      <div className="card">
        <p>For safety, a forgotten owner password can only be reset in your Vercel account. It takes about 3 minutes, and a laptop is easier.</p>
        <ol>
          <li>Open <a href="https://vercel.com/dashboard">Vercel</a>, log in and open your turf project.</li>
          <li>Open <b>Environment Variables</b> from the side menu.</li>
          <li>Next to <b>OWNER_PASSWORD</b>, tap the three dots, then <b>Edit</b>.</li>
          <li>Type a new password as the value and tap <b>Save</b>. Write it down somewhere safe.</li>
          <li>Open <b>Deployments</b>. On the newest one marked Production, tap the three dots, then <b>Redeploy</b>.</li>
          <li>When it says Ready, come back here and log in with the new password. Your ID is the owner mobile number of your turf.</li>
        </ol>
        <p className="muted">This logs the owner out on every phone. Bookings and players stay as they are.</p>
      </div>
      <p className="muted center">Are you a player? <a href="/account/forgot">Get a new player password</a></p>
    </>
  );
}

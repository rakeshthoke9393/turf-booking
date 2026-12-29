// Logo and slogan at the top of the first page and the login pages. The spaces stay empty until these are filled in.
const LOGO = ""; // an image in /public, e.g. "/logo.png"
const SLOGAN = "";

export default function Brand() {
  return (
    <div className="brand">
      <div className="logo">{LOGO && <img src={LOGO} alt="TurfBook" />}</div>
      <p className="slogan">{SLOGAN}</p>
    </div>
  );
}

// Logo and slogan at the top of the first page and the login pages. Until there is a logo, the name shows in its place; the slogan space stays empty.
const LOGO = ""; // an image in /public, e.g. "/logo.png"
const SLOGAN = "";

export default function Brand() {
  return (
    <div className="brand">
      <div className="logo">{LOGO ? <img src={LOGO} alt="BookMyTurf" /> : <strong>BookMyTurf</strong>}</div>
      <p className="slogan">{SLOGAN}</p>
    </div>
  );
}

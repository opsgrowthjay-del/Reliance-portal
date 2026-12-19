export function BrandMark({
  kicker,
  title,
  detail,
  size = "md",
}: {
  kicker?: string;
  title: string;
  detail?: string;
  size?: "md" | "lg";
}) {
  const logo = size === "lg" ? 56 : 42;
  return (
    <div className="brand-lockup">
      <img
        className="brand-logo"
        src="/lead-reliance-mark.png"
        alt="Reliance"
        width={logo}
        height={logo}
      />
      <div>
        <p className="brand-name">{kicker || "Reliance Client Portal"}</p>
        <h1 className={size === "lg" ? "brand-title brand-title-lg" : "brand-title"}>{title}</h1>
        {detail ? <p className="brand-detail">{detail}</p> : null}
      </div>
    </div>
  );
}

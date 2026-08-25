import TridentIcon from "./TridentIcon";

export default function BrandMark({ align = "center" }) {
  return (
    <div className={`brand-mark align-${align}`}>
      <span className="brand-badge">
        <TridentIcon size={24} />
      </span>
      <span className="brand-text">
        <span className="brand-name">Triton Buzzer</span>
        <span className="brand-sub">ACS QUIZ BUZZER</span>
      </span>
    </div>
  );
}

import "./Segment.scss";

export default function Segment({ text, active, onClick }) {
  return (
    <div
      className={active ? "segment__item _active" : "segment__item"}
      onClick={onClick}
      role="button"
      tabIndex="0"
      aria-pressed={active}
    >
      {text}
    </div>
  );
}

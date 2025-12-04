import Segment from "./Segment";

export default function Segments({ selected, onSelect, brands = [] }) {
  const specialSegments = ["Все бренды"];
  const allSegments = [...specialSegments, ...brands.map((b) => b.name)];

  return (
    <nav className="content__segment segment">
      {allSegments.map((text) => (
        <Segment
          key={text}
          text={text}
          active={selected === text}
          onClick={() => onSelect(text)}
        />
      ))}
    </nav>
  );
}

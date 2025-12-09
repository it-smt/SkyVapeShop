import { useEffect, useMemo, useRef, useState } from "react";
import "./Segment.scss";

export default function Segments({ selected, onSelect, brands = [] }) {
  const containerRef = useRef(null);
  const itemsRef = useRef([]);
  const [sliderStyle, setSliderStyle] = useState({ width: 0, left: 0 });

  // Мемоизируем массив сегментов
  const allSegments = useMemo(() => {
    return ["Все бренды", ...brands.map((b) => b.name)];
  }, [brands]);

  // Обновляем позицию слайдера
  useEffect(() => {
    const updateSlider = () => {
      const activeIndex = allSegments.indexOf(selected);
      const activeElement = itemsRef.current[activeIndex];

      if (activeElement) {
        const newStyle = {
          width: activeElement.offsetWidth,
          left: activeElement.offsetLeft,
        };

        setSliderStyle((prev) => {
          // Обновляем только если реально изменилось
          if (prev.width !== newStyle.width || prev.left !== newStyle.left) {
            return newStyle;
          }
          return prev;
        });
      }
    };

    updateSlider();

    // Обновляем при ресайзе
    window.addEventListener("resize", updateSlider);
    return () => window.removeEventListener("resize", updateSlider);
  }, [selected, allSegments]);

  return (
    <nav className="segment" ref={containerRef}>
      {/* Скользящая плашка */}
      <div
        className="segment__slider"
        style={{
          width: sliderStyle.width,
          transform: `translateX(${sliderStyle.left}px)`,
        }}
      />

      {allSegments.map((text, index) => (
        <button
          key={text}
          ref={(el) => (itemsRef.current[index] = el)}
          className={`segment__item ${selected === text ? "_active" : ""}`}
          onClick={() => onSelect(text)}
          type="button"
        >
          {text}
        </button>
      ))}
    </nav>
  );
}

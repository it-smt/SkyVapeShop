import { useEffect, useRef } from "react";
import "./Particles.scss";

export default function Particles() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement("div");
      particle.classList.add("particle");

      const size = Math.random() * 3 + 1;
      const xPos = Math.random() * 100;
      const delay = Math.random() * 5;
      const duration = Math.random() * 60 + 30;

      particle.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        left: ${xPos}vw;
        animation-delay: ${delay}s;
        animation-duration: ${duration}s;
      `;

      container.appendChild(particle);
    }

    return () => {
      container.innerHTML = "";
    };
  }, []);

  return <div className="particles-container" ref={containerRef} />;
}

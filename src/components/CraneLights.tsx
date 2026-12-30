import type { CSSProperties } from "react";

// Coordinates in the original Łasztownia panorama, before the arena crops it.
const cranes = [
  { x: 24, y: 58, reflectionX: 55, reflectionY: 97, color: "#f35acb" },
  { x: 55, y: 63, reflectionX: 67, reflectionY: 92, color: "#67f0cd" },
  { x: 72, y: 66, reflectionX: 75, reflectionY: 86, color: "#ffbb79" },
];

export function CraneLights({ discovery = false }: { discovery?: boolean }) {
  return (
    <div className="crane-lights" data-discovery={discovery || undefined} aria-hidden="true">
      {cranes.map(({ x, y, reflectionX, reflectionY, color }, index) => (
        <span key={x} className="crane-light" style={{
          "--lamp-x": `${x}%`,
          "--lamp-y": `${y}%`,
          "--reflection-x": `${reflectionX}%`,
          "--reflection-y": `${reflectionY}%`,
          "--lamp-color": color,
          "--lamp-delay": `${index * 260}ms`,
        } as CSSProperties} />
      ))}
    </div>
  );
}

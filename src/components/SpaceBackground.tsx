"use client";

import { useEffect, useState } from "react";

export default function SpaceBackground() {
  const [stars, setStars] = useState<React.ReactNode[] | null>(null);

  useEffect(() => {
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < 800; i++) {
      nodes.push(
        <div
          key={i}
          className="star"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            width: `${Math.random() * 2}px`,
            height: `${Math.random() * 2}px`,
            opacity: Math.random(),
          }}
        />
      );
    }
    setStars(nodes);
  }, []);

  return (
    <div className="space-background" aria-hidden>
      <div className="stars">{stars}</div>
      <div className="moon" />
    </div>
  );
}

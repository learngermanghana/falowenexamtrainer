import React, { useRef, useState } from "react";
import { MovementActor } from "./GameMovement";

// Destination buttons own the gameplay action. Dropping on one uses the
// same validation and progress path as tapping it or pressing Enter.
export default function DestinationWalk({ character = "lukas", children, disabled = false }) {
  const area = useRef(null);
  const pointer = useRef(null);
  const [point, setPoint] = useState(null);
  const [dragging, setDragging] = useState(false);

  function move(event) {
    if (event.pointerId !== pointer.current) return;
    const bounds = area.current.getBoundingClientRect();
    if (bounds.width) setPoint({
      x: (event.clientX - bounds.left) * 100 / bounds.width,
      y: Math.max(24, Math.min(bounds.height - 24, event.clientY - bounds.top)),
    });
  }

  function stop(event) {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    setDragging(false);
    setPoint(null);
    const destination = event.type === "pointerup"
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-game-destination]")
      : null;
    if (destination && area.current.contains(destination) && !destination.matches(":disabled")) {
      destination.click();
    }
  }

  if (disabled) return children;

  return (
    <div className="destination-walk" data-dragging={dragging} ref={area}>
      <div className="destination-walk-lane">
        <MovementActor character={character} position={15} />
        <span
          className="destination-walk-handle"
          aria-hidden="true"
          data-game-silent=""
          onPointerDown={(event) => {
            if (pointer.current !== null || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer.current = event.pointerId;
            setDragging(true);
            move(event);
          }}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
        />
        <small>Zieh die Figur zum Ziel oder wähle das Ziel direkt.</small>
      </div>
      {children}
      {point && <div className="destination-walk-ghost" style={{ top: point.y }}>
        <MovementActor character={character} position={point.x} action="walk" gesture="wave" />
      </div>}
    </div>
  );
}

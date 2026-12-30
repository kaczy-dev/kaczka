import { useLayoutEffect, useState } from "react";
import type { DodgeInput } from "@/game/bossReaction";
import { observeCombatInterruptions } from "./useCombatInput";

type Point = Pick<PointerEvent, "pointerId" | "clientX" | "clientY">;

export function createDodgeGesture() {
  let start: Point | undefined;
  const cancel = () => { start = undefined; };
  function move(point: Point) {
    if (!start || start.pointerId !== point.pointerId) return;
    const dx = point.clientX - start.clientX;
    const dy = Math.abs(point.clientY - start.clientY);
    if (dy > 12 && dy > Math.abs(dx)) {
      cancel();
      return;
    }
    return { dx, dy };
  }
  return {
    begin({ pointerId, clientX, clientY }: Point) {
      start ??= { pointerId, clientX, clientY };
    },
    move,
    finish(point: Point): DodgeInput | undefined {
      const delta = move(point);
      if (!delta) return;
      cancel();
      const { dx, dy } = delta;
      if (Math.abs(dx) >= 24 && Math.abs(dx) >= 1.4 * dy) return dx < 0 ? "left" : "right";
      // Short and ambiguous gestures keep the base dodge.
      if (Math.hypot(dx, dy) < 36) return "tap";
    },
    interrupt(pointerId: number) {
      if (start?.pointerId === pointerId) cancel();
    },
    cancel,
  };
}

export function useDodgeInput(warningEndsAt: number | null, dodge: (input: DodgeInput) => void) {
  const [gesture] = useState(createDodgeGesture);
  useLayoutEffect(() => {
    if (warningEndsAt === null) return;
    const stop = observeCombatInterruptions(gesture.cancel);
    return () => {
      stop();
      gesture.cancel();
    };
  }, [gesture, warningEndsAt]);
  return {
    onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary || event.button !== 0 || warningEndsAt === null) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.begin(event);
    },
    onPointerMove: gesture.move,
    onPointerCancel: (event: React.PointerEvent) => gesture.interrupt(event.pointerId),
    onLostPointerCapture: (event: React.PointerEvent) => gesture.interrupt(event.pointerId),
    onPointerUp(event: React.PointerEvent<HTMLButtonElement>) {
      const input = gesture.finish(event);
      if (input) dodge(input);
    },
    onClick(event: React.MouseEvent<HTMLButtonElement>) {
      // A pointer was already handled on release. Keep keyboard and assistive activation.
      if (event.detail === 0) dodge("tap");
    },
    onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.altKey || event.ctrlKey || event.metaKey || warningEndsAt === null) return;
      event.preventDefault();
      if (!event.repeat) dodge(event.key === "ArrowLeft" ? "left" : "right");
    },
  };
}

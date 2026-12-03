import { Check, X } from "lucide-react";

export type TargetState = "up" | "down" | "fail";

/**
 * One drop target: a test. It stands until its test passes, then drops into
 * its slot and its lamp lights.
 */
export function Target({ state, face, hidden = false }: { state: TargetState; face: string; hidden?: boolean }) {
  return (
    <span className="target" data-state={state}>
      <span className={`lamp size-3 ${state === "fail" ? "lamp-flame" : "lamp-jade"}`} data-lit={state !== "up"} />
      <span className="target-slot">
        <span className="target-plate">
          {state === "down" ? (
            <Check size={16} strokeWidth={4} aria-hidden />
          ) : state === "fail" ? (
            <X size={16} strokeWidth={4} aria-hidden />
          ) : hidden ? (
            "?"
          ) : (
            face
          )}
        </span>
      </span>
    </span>
  );
}

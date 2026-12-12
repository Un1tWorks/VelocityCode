import { useId } from "react";
import { B, BEAM, BODY, BULB, FINS, O, P, RING, TAG, VIEW } from "./logo-paths";

/** Literele sunt colorate în întuneric și negre unde le atinge lumina. Varianta LED este în intro. */
export function Logo() {
  const id = useId();
  return (
    <svg className="logo-svg" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
      <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="134" x2="573" y1="0" y2="0">
        <stop stopColor="#8a74ff" /><stop offset=".5" stopColor="#ff62b0" /><stop offset="1" stopColor="#ff6a45" />
      </linearGradient>
      <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1={BULB.x} y1={BULB.y} x2="332" y2="235">
        <stop stopColor="#ffe08a" /><stop offset=".7" stopColor="#ffb932" />
      </linearGradient>
      <clipPath id={`${id}c`}><path d={BEAM} /></clipPath>
      <path d={B + O + P + BEAM + BODY + RING} fill="#0b0912" stroke="#0b0912" strokeWidth="18" strokeLinejoin="round" />
      <path d={B + O + P} fill={`url(#${id}l)`} />
      <path d={BEAM} fill={`url(#${id}b)`} />
      <path d={B + O + P + TAG} fill="#0b0912" clipPath={`url(#${id}c)`} />
      <path d={BODY} fill="#f5f0f7" />
      <path d={FINS} stroke="#b7abdf" strokeWidth="5" strokeLinecap="round" />
      <path d={RING} fill="#ff6a45" />
    </svg>
  );
}

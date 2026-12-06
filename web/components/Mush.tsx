"use client";

/**
 * Mush: the research agent's mascot. An original kawaii mushroom drawn as inline SVG.
 *
 * - <Mush> draws one pose (stand, walk, or lying on its tummy typing on a laptop) with an expression.
 * - <MushStage> is the live-run scene: Mush walks a short path, now and then lies down to type,
 *   shows a thought bubble with a few words of status, turns purple when the run is struggling,
 *   and hops when it's done. No sound.
 *
 * Mush uses its own sticker palette (it carries its own outline) so it reads on light and dark
 * backgrounds. All motion stops under prefers-reduced-motion: Mush holds a still pose.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

export type MushPose = "stand" | "walk" | "work";
export type MushFace = "neutral" | "focused" | "determined" | "straining" | "happy" | "sad";

const C = {
  cap: "#e0383e",
  capDark: "#a21f2b",
  capPurple: "#8e5bd8",
  capPurpleDark: "#5b2d9e",
  spot: "#fff8f1",
  body: "#fff3e3",
  line: "#5b2a2e",
  eye: "#3a2320",
  blush: "#f59bb0",
  sweat: "#8fd0ff",
  grass: "#5cb85c",
  grassDark: "#3f8f43",
  laptop: "#c7cbd3",
  laptopLine: "#4b505c",
  screen: "#22252d",
};

const CSS = `
.mush{overflow:visible}
.mush .m-o{transform-box:fill-box;transform-origin:center}
.mush .m-v{transform-box:view-box}
.mush .m-cap path.m-capfill{transition:fill .9s ease,stroke .9s ease}
.mush .m-blink{animation:m-blink 4.2s infinite}
.mush.m-walk .m-bob{animation:m-bob .5s ease-in-out infinite}
.mush.m-walk .m-legL{animation:m-step .5s ease-in-out infinite}
.mush.m-walk .m-legR{animation:m-step .5s ease-in-out infinite;animation-delay:-.25s}
.mush.m-walk .m-armL{animation:m-swing .5s ease-in-out infinite}
.mush.m-walk .m-armR{animation:m-swing .5s ease-in-out infinite;animation-delay:-.25s}
.mush.m-stand .m-bob{animation:m-breathe 3s ease-in-out infinite}
.mush.m-work .m-typeA{animation:m-type .26s ease-in-out infinite}
.mush.m-work .m-typeB{animation:m-type .26s ease-in-out infinite;animation-delay:-.13s}
.mush.m-work.m-hard .m-typeA,.mush.m-work.m-hard .m-typeB{animation-duration:.15s}
.mush.m-work .m-kickA{animation:m-kick 1.4s ease-in-out infinite}
.mush.m-work .m-kickB{animation:m-kick 1.4s ease-in-out infinite;animation-delay:-.7s}
.mush.m-work .m-head{animation:m-nod 2.4s ease-in-out infinite}
.mush .m-code{animation:m-code 1.6s steps(1) infinite}
.mush .m-sweat{animation:m-sweat 1.3s ease-in infinite}
.mush.m-hop .m-bob{animation:m-hop .75s cubic-bezier(.3,.7,.4,1) 3}
@keyframes m-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes m-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.6px)}}
@keyframes m-breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-.8px)}}
@keyframes m-step{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.6px)}}
@keyframes m-swing{0%,100%{transform:rotate(14deg)}50%{transform:rotate(-14deg)}}
@keyframes m-type{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.8px)}}
@keyframes m-kick{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(16deg)}}
@keyframes m-nod{0%,100%{transform:translateY(0)}50%{transform:translateY(.8px)}}
@keyframes m-code{0%{opacity:.25}50%{opacity:1}}
@keyframes m-sweat{0%{transform:translateY(-1px);opacity:0}25%{opacity:1}100%{transform:translateY(5px);opacity:0}}
@keyframes m-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-9px)}65%{transform:translateY(0)}80%{transform:translateY(-2px)}}
@keyframes m-pop{0%{transform:translateY(3px) scale(.92);opacity:0}100%{transform:none;opacity:1}}
.m-pop{animation:m-pop .28s ease-out}
@media (prefers-reduced-motion:reduce){.mush *,.mush,.m-pop{animation:none!important;transition:none!important}}
`;

// Shared stylesheet. Rendered once by each top-level Mush/MushStage; identical text so duplicates are harmless.
function MushStyles() {
  return <style>{CSS}</style>;
}

/* ── Single pose ─────────────────────────────────────────── */

export function Mush({
  pose = "stand",
  face = "neutral",
  purple = false,
  hard = false,
  hop = false,
  grass = false,
  height = 84,
  className,
  styles = true,
}: {
  pose?: MushPose;
  face?: MushFace;
  /** Struggling: cap turns purple. */
  purple?: boolean;
  /** Typing faster (working very hard). */
  hard?: boolean;
  /** Celebrate: a few hops. */
  hop?: boolean;
  /** Grass tufts at the feet. */
  grass?: boolean;
  /** Rendered height in px (width follows the pose). */
  height?: number;
  className?: string;
  /** Set false when a parent already renders the stylesheet. */
  styles?: boolean;
}) {
  const work = pose === "work";
  const vb = work ? { w: 124, h: 76 } : { w: 80, h: 84 };
  // Same scale for both poses so Mush doesn't change size when it lies down.
  const scale = height / 84;
  const cls = ["mush", `m-${pose}`, hard && "m-hard", hop && "m-hop", className].filter(Boolean).join(" ");
  return (
    <svg
      viewBox={`0 0 ${vb.w} ${vb.h}`}
      width={Math.round(vb.w * scale)}
      height={Math.round(vb.h * scale)}
      className={cls}
      aria-hidden
      focusable="false"
    >
      {styles && <MushStyles />}
      {work ? <WorkPose face={face} purple={purple} /> : <StandPose face={face} purple={purple} armsUp={face === "happy"} />}
      {grass && !work && (
        <g>
          <Tuft x={14} y={84} />
          <Tuft x={64} y={84} flip />
        </g>
      )}
    </svg>
  );
}

function StandPose({ face, purple, armsUp }: { face: MushFace; purple: boolean; armsUp: boolean }) {
  return (
    <g className="m-o m-bob">
      {/* legs */}
      <g className="m-o m-legL">
        <ellipse cx="33" cy="76" rx="4.6" ry="5" fill={C.body} stroke={C.line} strokeWidth="2" />
      </g>
      <g className="m-o m-legR">
        <ellipse cx="47" cy="76" rx="4.6" ry="5" fill={C.body} stroke={C.line} strokeWidth="2" />
      </g>
      {/* arms */}
      {armsUp ? (
        <g>
          <ellipse cx="18" cy="49" rx="3.4" ry="5.6" transform="rotate(-32 18 49)" fill={C.body} stroke={C.line} strokeWidth="2" />
          <ellipse cx="62" cy="49" rx="3.4" ry="5.6" transform="rotate(32 62 49)" fill={C.body} stroke={C.line} strokeWidth="2" />
        </g>
      ) : (
        <g>
          <g className="m-v m-armL" style={{ transformOrigin: "23px 56px" }}>
            <ellipse cx="20.5" cy="62" rx="3.4" ry="5.6" transform="rotate(18 20.5 62)" fill={C.body} stroke={C.line} strokeWidth="2" />
          </g>
          <g className="m-v m-armR" style={{ transformOrigin: "57px 56px" }}>
            <ellipse cx="59.5" cy="62" rx="3.4" ry="5.6" transform="rotate(-18 59.5 62)" fill={C.body} stroke={C.line} strokeWidth="2" />
          </g>
        </g>
      )}
      {/* body */}
      <path d="M24 40 C20 50 19.5 63 23 70 C27 76.5 53 76.5 57 70 C60.5 63 60 50 56 40 Z" fill={C.body} stroke={C.line} strokeWidth="2.2" />
      <Face x={40} y={55} face={face} />
      <Cap purple={purple} />
    </g>
  );
}

function WorkPose({ face, purple }: { face: MushFace; purple: boolean }) {
  return (
    <g>
      {/* kicking legs, behind the body */}
      <g className="m-v m-kickA" style={{ transformOrigin: "22px 62px" }}>
        <ellipse cx="17" cy="51" rx="4.2" ry="6.4" transform="rotate(-28 17 51)" fill={C.body} stroke={C.line} strokeWidth="2" />
      </g>
      <g className="m-v m-kickB" style={{ transformOrigin: "26px 62px" }}>
        <ellipse cx="25" cy="49" rx="4.2" ry="6.4" transform="rotate(-8 25 49)" fill={C.body} stroke={C.line} strokeWidth="2" />
      </g>
      {/* lower body lying flat */}
      <rect x="13" y="56" width="54" height="16" rx="8" fill={C.body} stroke={C.line} strokeWidth="2.2" />
      {/* laptop: screen turned a little toward us, code lines blinking */}
      <polygon points="91,65 96,40 121,43 117,65" fill={C.screen} stroke={C.laptopLine} strokeWidth="1.6" strokeLinejoin="round" />
      <g strokeWidth="2" strokeLinecap="round">
        <path d="M99 47 H108" stroke="#7db8ff" className="m-code" />
        <path d="M98 52 H113" stroke="#5ad38c" className="m-code" style={{ animationDelay: "-.4s" }} />
        <path d="M98 57 H106" stroke="#f59bb0" className="m-code" style={{ animationDelay: "-.8s" }} />
        <path d="M97 61 H110" stroke="#7db8ff" className="m-code" style={{ animationDelay: "-1.2s" }} />
      </g>
      <polygon points="80,65 119,65 122,70 77,70" fill={C.laptop} stroke={C.laptopLine} strokeWidth="1.6" strokeLinejoin="round" />
      {/* head + cap, propped up */}
      <g className="m-o m-head">
        <ellipse cx="66" cy="52" rx="19" ry="16.5" fill={C.body} stroke={C.line} strokeWidth="2.2" />
        <Face x={68} y={52} face={face} />
        <g transform="translate(66 40) rotate(9) scale(0.84) translate(-40 -44)">
          <Cap purple={purple} />
        </g>
      </g>
      {/* hands on the keyboard */}
      <g className="m-o m-typeA">
        <ellipse cx="80" cy="64.5" rx="5" ry="3.3" fill={C.body} stroke={C.line} strokeWidth="2" />
      </g>
      <g className="m-o m-typeB">
        <ellipse cx="89" cy="64.5" rx="5" ry="3.3" fill={C.body} stroke={C.line} strokeWidth="2" />
      </g>
    </g>
  );
}

function Cap({ purple }: { purple: boolean }) {
  return (
    <g className="m-cap">
      <path
        className="m-capfill"
        d="M6 38 C6 15 24 3 40 3 C56 3 74 15 74 38 C74 44 64 46.5 40 46.5 C16 46.5 6 44 6 38 Z"
        style={{ fill: purple ? C.capPurple : C.cap, stroke: purple ? C.capPurpleDark : C.capDark }}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <g fill={C.spot}>
        <circle cx="24" cy="19" r="5.5" />
        <circle cx="42" cy="11" r="4" />
        <circle cx="57" cy="22" r="6.5" />
        <circle cx="36" cy="30" r="3.4" />
        <circle cx="15" cy="33" r="2.6" />
        <circle cx="66" cy="36" r="2.6" />
        <circle cx="47" cy="38" r="2" />
      </g>
      {/* soft highlight on the dome */}
      <path d="M14 26 C16 17 22 11 29 8" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

function Face({ x, y, face }: { x: number; y: number; face: MushFace }) {
  const L = x - 7;
  const R = x + 7;
  const stroke = { fill: "none", stroke: C.line, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const roundEyes = (
    <g className={face === "neutral" || face === "focused" ? "m-o m-blink" : undefined}>
      {[L, R].map((ex) => (
        <g key={ex}>
          <circle cx={ex} cy={y} r={face === "focused" ? 3.2 : 3.7} fill={C.eye} />
          <circle cx={ex + 1.2} cy={y - 1.3} r="1.15" fill="#fff" />
        </g>
      ))}
    </g>
  );

  let eyes = roundEyes;
  let brows: ReactNode = null;
  let mouth: ReactNode;
  let extra: ReactNode = null;

  switch (face) {
    case "focused":
      brows = <path d={`M${L - 3} ${y - 6} H${L + 2.5} M${R - 2.5} ${y - 6} H${R + 3}`} {...stroke} />;
      mouth = <path d={`M${x - 2.5} ${y + 6} H${x + 2.5}`} {...stroke} />;
      break;
    case "determined":
      brows = <path d={`M${L - 3.5} ${y - 7.5} L${L + 3} ${y - 5} M${R - 3} ${y - 5} L${R + 3.5} ${y - 7.5}`} {...stroke} strokeWidth={1.9} />;
      mouth = <path d={`M${x - 4} ${y + 5.5} q2 2.4 4 0 q2 2.4 4 0`} {...stroke} />;
      break;
    case "straining":
      eyes = <path d={`M${L - 3} ${y - 3} L${L + 2} ${y} L${L - 3} ${y + 3} M${R + 3} ${y - 3} L${R - 2} ${y} L${R + 3} ${y + 3}`} {...stroke} stroke={C.eye} strokeWidth={2} />;
      mouth = <path d={`M${x - 4} ${y + 6.5} l2 -1.5 l2 1.5 l2 -1.5 l2 1.5`} {...stroke} />;
      extra = (
        <path
          className="m-o m-sweat"
          d={`M${R + 9} ${y - 7} q2.6 3.6 0 5.2 q-2.6 -1.6 0 -5.2 Z`}
          fill={C.sweat}
          stroke="#4a9fd8"
          strokeWidth="0.8"
        />
      );
      break;
    case "happy":
      eyes = <path d={`M${L - 3} ${y + 1} Q${L} ${y - 4} ${L + 3} ${y + 1} M${R - 3} ${y + 1} Q${R} ${y - 4} ${R + 3} ${y + 1}`} {...stroke} stroke={C.eye} strokeWidth={2} />;
      mouth = (
        <g>
          <path d={`M${x - 4.5} ${y + 4.5} Q${x} ${y + 11.5} ${x + 4.5} ${y + 4.5} Z`} fill="#7a2a33" stroke={C.line} strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx={x} cy={y + 8} rx="2" ry="1.2" fill="#f27c92" />
        </g>
      );
      break;
    case "sad":
      brows = <path d={`M${L - 3} ${y - 5} L${L + 2.5} ${y - 7} M${R - 2.5} ${y - 7} L${R + 3} ${y - 5}`} {...stroke} />;
      mouth = <path d={`M${x - 3} ${y + 7} Q${x} ${y + 4.5} ${x + 3} ${y + 7}`} {...stroke} />;
      break;
    default:
      mouth = <path d={`M${x - 4} ${y + 5} q2 2.6 4 0 q2 2.6 4 0`} {...stroke} />;
  }

  return (
    <g>
      <ellipse cx={x - 12} cy={y + 4.5} rx="3" ry="1.8" fill={C.blush} opacity={face === "happy" ? 1 : 0.8} />
      <ellipse cx={x + 12} cy={y + 4.5} rx="3" ry="1.8" fill={C.blush} opacity={face === "happy" ? 1 : 0.8} />
      {eyes}
      {brows}
      {mouth}
      {extra}
    </g>
  );
}

function Tuft({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})${flip ? " scale(-1 1)" : ""}`} fill={C.grass} stroke={C.grassDark} strokeWidth="1" strokeLinejoin="round">
      <path d="M0 0 C-1 -4 -3 -6 -5 -7 C-2 -6 0 -4 1 -2 C1 -5 2 -8 4 -10 C3 -7 3 -4 3.5 -1 C4.5 -3 6 -5 8 -5.5 C6 -3.5 5.5 -1.5 5.5 0 Z" />
    </g>
  );
}

/* ── Live-run scene ──────────────────────────────────────── */

export type MushStatus = "running" | "done" | "error";

const WORK_FACES: MushFace[] = ["focused", "determined", "focused", "straining"];
const HARD_FACES: MushFace[] = ["straining", "determined", "straining", "straining"];
const MUSH_H = 72; // px; Mush's standing height on the stage
const SPEED = 24; // px per second

export function MushStage({
  status,
  thought,
  struggling = false,
  className,
}: {
  status: MushStatus;
  /** A few words of status for the thought bubble. */
  thought: string;
  /** Run is taking long or hitting warnings: works harder, cap turns purple. */
  struggling?: boolean;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);
  const xRef = useRef<number | null>(null);
  const dirRef = useRef<1 | -1>(1);
  const strugglingRef = useRef(struggling);
  strugglingRef.current = struggling;

  const [pose, setPose] = useState<"walk" | "work">("walk");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [beat, setBeat] = useState(0);

  // Alternate between strolling and lying down to type.
  useEffect(() => {
    if (status !== "running" || reduced) return;
    let t: ReturnType<typeof setTimeout>;
    const go = (p: "walk" | "work") => {
      setPose(p);
      const hard = strugglingRef.current;
      const ms = p === "walk" ? (hard ? 2600 : 4200 + Math.random() * 2600) : hard ? 7500 : 4800 + Math.random() * 2600;
      t = setTimeout(() => go(p === "walk" ? "work" : "walk"), ms);
    };
    go("walk");
    return () => clearTimeout(t);
  }, [status, reduced]);

  // Expressions change while working.
  useEffect(() => {
    if (status !== "running" || reduced) return;
    const id = setInterval(() => setBeat((b) => b + 1), 2200);
    return () => clearInterval(id);
  }, [status, reduced]);

  // Walk back and forth on the path (direct DOM transform; no re-render per frame).
  useEffect(() => {
    const track = trackRef.current;
    const actor = actorRef.current;
    if (!track || !actor) return;
    const margin = Math.round((124 * MUSH_H) / 84 / 2) + 4; // half of the lying-down width
    const bounds = () => {
      const w = track.clientWidth;
      return { min: margin, max: Math.max(margin, w - margin) };
    };
    const place = () => {
      const { min, max } = bounds();
      if (reduced) xRef.current = (min + max) / 2; // still pose: sit in the middle of the path
      else if (xRef.current === null) xRef.current = status !== "running" ? (min + max) / 2 : min;
      xRef.current = Math.min(max, Math.max(min, xRef.current));
      actor.style.transform = `translateX(${xRef.current}px)`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(track);
    if (status !== "running" || pose !== "walk" || reduced) return () => ro.disconnect();

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { min, max } = bounds();
      let x = (xRef.current ?? min) + dirRef.current * SPEED * (strugglingRef.current ? 1.35 : 1) * dt;
      if (x >= max || x <= min) {
        x = Math.min(max, Math.max(min, x));
        dirRef.current = dirRef.current === 1 ? -1 : 1;
        setFacing(dirRef.current);
      }
      xRef.current = x;
      actor.style.transform = `translateX(${x}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [status, pose, reduced]);

  let drawPose: MushPose;
  let face: MushFace;
  if (status === "done") {
    drawPose = "stand";
    face = "happy";
  } else if (status === "error") {
    drawPose = "stand";
    face = "sad";
  } else if (reduced) {
    drawPose = "work";
    face = struggling ? "straining" : "focused";
  } else if (pose === "walk") {
    drawPose = "walk";
    face = struggling ? "straining" : "neutral";
  } else {
    drawPose = "work";
    face = (struggling ? HARD_FACES : WORK_FACES)[beat % 4];
  }

  return (
    <div ref={trackRef} className={["relative h-[150px] w-full select-none", className].filter(Boolean).join(" ")}>
      <MushStyles />
      {/* the path: a hairline with a few grass tufts */}
      <div aria-hidden className="absolute inset-x-0 bottom-[10px] border-t border-dashed border-line-strong" />
      <svg aria-hidden className="absolute bottom-[10px] left-[6%]" width="14" height="12" viewBox="-6 -11 14 12">
        <Tuft x={0} y={0} />
      </svg>
      <svg aria-hidden className="absolute bottom-[10px] right-[8%]" width="14" height="12" viewBox="-6 -11 14 12">
        <Tuft x={0} y={0} flip />
      </svg>
      <svg aria-hidden className="absolute bottom-[10px] left-[47%]" width="14" height="12" viewBox="-6 -11 14 12">
        <Tuft x={0} y={0} />
      </svg>

      <div ref={actorRef} className="absolute bottom-[8px] left-0 will-change-transform">
        <div className="flex -translate-x-1/2 flex-col items-center">
          <ThoughtBubble text={thought} />
          <div style={{ transform: facing === -1 ? "scaleX(-1)" : undefined }}>
            <Mush
              pose={drawPose}
              face={face}
              purple={status === "running" && struggling}
              hard={struggling}
              hop={status === "done"}
              height={MUSH_H}
              styles={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ThoughtBubble({ text }: { text: string }) {
  return (
    <div className="mb-0.5 flex flex-col items-center" aria-live="polite">
      <div
        key={text}
        className="m-pop whitespace-nowrap rounded-[14px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-[11px] leading-4 text-ink"
      >
        {text}
      </div>
      <span aria-hidden className="mt-[3px] h-[7px] w-[7px] rounded-full border border-line-strong bg-surface" />
      <span aria-hidden className="mt-[2px] h-[4px] w-[4px] rounded-full border border-line-strong bg-surface" />
    </div>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

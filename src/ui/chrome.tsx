import type { CSSProperties, ReactNode } from "react";
import { art } from "../assets/manifest";
import e1 from "../assets/spec/e1-slices.json";
import { formatRemaining, useDark, useNow } from "./media";

type SliceFile = Record<string, { slice_insets_at_2x_ltrb: number[] }>;
const slices = e1 as SliceFile;

export function sliceFrom(ltrb: number[], src: string): CSSProperties {
  const [l, t, r, b] = ltrb;
  return {
    borderStyle: "solid",
    borderColor: "transparent",
    borderWidth: `${t / 2}px ${r / 2}px ${b / 2}px ${l / 2}px`,
    borderImageSource: `url(${src})`,
    borderImageSlice: `${t} ${r} ${b} ${l} fill`,
    borderImageWidth: `${t / 2}px ${r / 2}px ${b / 2}px ${l / 2}px`,
    borderImageRepeat: "stretch",
    background: "none",
  };
}

export function sliceStyle(key: string, src: string): CSSProperties {
  return sliceFrom(slices[key].slice_insets_at_2x_ltrb, src);
}

export function Wordmark({ height = 46 }: { height?: number }) {
  const dark = useDark();
  return <img className="wordmark" src={dark ? art["A2.light"] : art["A2.dark"]} alt="Bibdle" style={{ height }} />;
}

export function IconButton({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="icon-btn"
      style={sliceStyle("button-secondary-normal", art["E1.button-secondary-normal"])}
      onClick={onClick}
    >
      <img src={icon} alt="" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

export function TextButton({
  children,
  onClick,
  kind = "primary",
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "secondary";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const prefix = kind === "primary" ? "button-primary" : "button-secondary";
  return (
    <button
      type={type}
      className={`text-btn ${kind}`}
      disabled={disabled}
      onClick={onClick}
      style={
        {
          ...sliceStyle(`${prefix}-normal`, art[`E1.${prefix}-normal` as "E1.button-primary-normal"]),
          "--btn-hover": `url(${art[`E1.${prefix}-hover` as "E1.button-primary-hover"]})`,
          "--btn-pressed": `url(${art[`E1.${prefix}-pressed` as "E1.button-primary-pressed"]})`,
          "--btn-disabled": `url(${art[`E1.${prefix}-disabled` as "E1.button-primary-disabled"]})`,
        } as CSSProperties
      }
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`panel ${className}`} style={sliceStyle("panel", art["E1.panel"])}>
      {children}
    </div>
  );
}

export function Countdown({ iso, compact = false }: { iso: string; compact?: boolean }) {
  const now = useNow();
  const left = formatRemaining(iso, now);
  const label = `${left.hours} hours ${left.minutes} minutes until new puzzles`;
  return (
    <div className={compact ? "clock clock-compact" : "clock"} role="timer" aria-label={label}>
      <div className="clock-face">
        <img src={art["B5.face"]} alt="" />
        <img className="hand" src={art["B5.hour"]} alt="" style={{ transform: `rotate(${left.hourAngle}deg)` }} />
        <img className="hand" src={art["B5.minute"]} alt="" style={{ transform: `rotate(${left.minuteAngle}deg)` }} />
        <img className="hand pin" src={art["B5.pin"]} alt="" />
      </div>
      <p className="clock-readout">
        {left.hours}h {String(left.minutes).padStart(2, "0")}m {String(left.seconds).padStart(2, "0")}s
      </p>
    </div>
  );
}

export function Splash({ label }: { label: string }) {
  const portrait = typeof window !== "undefined" && window.matchMedia("(orientation: portrait), (max-width: 800px)").matches;
  return (
    <div className="splash" style={{ backgroundImage: `url(${portrait ? art["A5.splash.portrait"] : art["A5.splash.landscape"]})` }}>
      <div className="splash-safe">
        <Wordmark height={72} />
        <p>{label}</p>
        <img className="splash-guide" src={art["A6.thinking"]} alt="" />
      </div>
    </div>
  );
}

export function Spot({
  kind,
  title,
  message,
  action,
}: {
  kind: "error" | "noPuzzle" | "empty" | "review";
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
}) {
  const src = {
    error: art["E5.error"],
    noPuzzle: art["E5.noPuzzle"],
    empty: art["E5.empty"],
    review: art["E5.review"],
  }[kind];
  const guide = kind === "error" ? art["A6.sympathy"] : kind === "noPuzzle" ? art["A6.sleeping"] : art["A6.idle"];
  return (
    <section className="spot">
      <img className="spot-art" src={src} alt="" />
      <img className="spot-guide" src={guide} alt="" />
      <div className="spot-copy">
        <h1>{title}</h1>
        <p>{message}</p>
        {action && <TextButton onClick={action.onClick}>{action.label}</TextButton>}
      </div>
    </section>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast" role="status" style={sliceStyle("toast", art["E1.toast"])}>
      {message}
    </div>
  );
}

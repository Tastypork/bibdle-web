import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { art } from "../assets/manifest";
import { avatarDiscColor, avatarInitial } from "../share/paint";
import { FlameIcon } from "./icons";

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function Button({
  children,
  onClick,
  kind = "primary",
  size = "md",
  type = "button",
  disabled = false,
  full = false,
  icon,
  testId,
  label,
}: {
  children?: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "secondary" | "quiet";
  size?: "sm" | "md" | "lg";
  type?: "button" | "submit";
  disabled?: boolean;
  full?: boolean;
  icon?: ReactNode;
  testId?: string;
  /** Spoken name, when the visible text is not enough. */
  label?: string;
}) {
  return (
    <button
      type={type}
      className={cx("btn", `btn-${kind}`, `btn-${size}`, full && "btn-full")}
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      aria-label={label}
    >
      {icon}
      {children && <span className="btn-label">{children}</span>}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  kind = "plain",
  pressed,
  expanded,
  testId,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  kind?: "plain" | "float";
  pressed?: boolean;
  expanded?: boolean;
  testId?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={cx("icon-btn", `icon-btn-${kind}`)}
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      onClick={onClick}
      data-testid={testId}
      disabled={disabled}
    >
      {icon}
    </button>
  );
}

/** One choice out of a few. Used for leaderboard periods and the testament filter. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cx("segment", option.id === value && "on")}
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Dots for guesses used out of the cap. The words are for screen readers. */
export function Pips({ used, max, label }: { used: number; max: number; label: string }) {
  return (
    <span className="pips" role="img" aria-label={label}>
      {Array.from({ length: max }, (_, index) => (
        <span key={index} className={index < used ? "pip used" : "pip"} />
      ))}
    </span>
  );
}

/** A flame and a day count. Nothing is drawn for a streak under 1. */
export function StreakBadge({ streak, size = "md" }: { streak: number | undefined; size?: "sm" | "md" }) {
  if (!streak || streak < 1) return null;
  const shown = streak > 999 ? "999+" : String(streak);
  return (
    <span className={cx("streak-badge", `streak-${size}`)} role="img" aria-label={`${streak} day streak`}>
      <FlameIcon size={size === "sm" ? 12 : 15} />
      <span className="num">{shown}</span>
    </span>
  );
}

/** A round picture. A missing or broken picture becomes the first letter of the name on a colored disc. */
export function Avatar({ src, name, size = 40, streak }: { src?: string | null; name?: string | null; size?: number; streak?: number }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  const showImage = Boolean(src) && !broken;
  return (
    <span className="avatar" style={{ "--avatar": `${size}px` } as CSSProperties}>
      {showImage ? (
        <img src={src ?? undefined} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setBroken(true)} />
      ) : (
        <span className="avatar-initial" style={{ background: avatarDiscColor(name) }} aria-hidden="true">
          {avatarInitial(name)}
        </span>
      )}
      {streak !== undefined && streak >= 1 && (
        <span className="avatar-badge">
          <StreakBadge streak={streak} size="sm" />
        </span>
      )}
    </span>
  );
}

export function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span className={cx("skeleton", className)} style={style} aria-hidden="true" />;
}

/**
 * A panel that scrolls by touch, with no scrollbar. The top and bottom edges fade
 * while there is more content in that direction.
 */
export function ScrollArea({
  children,
  className = "",
  watch,
  label,
  innerRef,
  testId,
}: {
  children: ReactNode;
  className?: string;
  /** Re-measure when this changes. */
  watch?: unknown;
  label?: string;
  innerRef?: Ref<HTMLDivElement>;
  testId?: string;
}) {
  const own = useRef<HTMLDivElement | null>(null);
  const [more, setMore] = useState({ up: false, down: false });

  const measure = useCallback(() => {
    const node = own.current;
    if (!node) return;
    const up = node.scrollTop > 2;
    const down = node.scrollTop + node.clientHeight < node.scrollHeight - 2;
    setMore((prev) => (prev.up === up && prev.down === down ? prev : { up, down }));
  }, []);

  useLayoutEffect(() => {
    measure();
    const node = own.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    for (const child of Array.from(node.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [measure, watch]);

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      own.current = node;
      if (typeof innerRef === "function") innerRef(node);
      else if (innerRef) (innerRef as { current: HTMLDivElement | null }).current = node;
    },
    [innerRef],
  );

  return (
    <div
      ref={setRef}
      className={cx("scroll", className)}
      data-more-up={more.up}
      data-more-down={more.down}
      data-testid={testId}
      onScroll={measure}
      role={label ? "region" : undefined}
      aria-label={label}
      tabIndex={label ? 0 : undefined}
    >
      {children}
    </div>
  );
}

type Mood = "error" | "noPuzzle" | "empty" | "review";

const MOOD_ART: Record<Mood, string> = {
  error: art["E5.error"],
  noPuzzle: art["E5.noPuzzle"],
  empty: art["E5.empty"],
  review: art["E5.review"],
};

/** Empty and error states. The sheep is in the picture, and the words sit under it. */
export function StateMessage({
  mood,
  title,
  message,
  action,
  compact = false,
}: {
  mood: Mood;
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
  compact?: boolean;
}) {
  return (
    <section className={cx("state", compact && "state-compact")}>
      <img className="state-art" src={MOOD_ART[mood]} alt="" width={1200} height={800} />
      <h2>{title}</h2>
      <p>{message}</p>
      {action && (
        <Button kind="primary" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </section>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}

export { cx };

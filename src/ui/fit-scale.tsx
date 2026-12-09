import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Scales a block into the space it is given. The page itself does not scroll. */
export function FitScale({ children, watch, className = "" }: { children: ReactNode; watch?: string; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const outerEl = outer.current;
    const innerEl = inner.current;
    if (!outerEl || !innerEl) return;

    const measure = () => {
      const previous = innerEl.style.transform;
      innerEl.style.transform = "none";
      const availH = outerEl.clientHeight;
      const availW = outerEl.clientWidth;
      const needH = innerEl.scrollHeight;
      const needW = innerEl.scrollWidth;
      innerEl.style.transform = previous;
      const next = Math.min(1, availH / Math.max(needH, 1), availW / Math.max(needW, 1));
      const clamped = Number.isFinite(next) && next > 0 ? Math.min(1, next) : 1;
      setScale((current) => (Math.abs(current - clamped) < 0.01 ? current : clamped));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outerEl);
    return () => observer.disconnect();
  }, [watch]);

  return (
    <div className={`fit-scale ${className}`.trim()} ref={outer}>
      <div
        className="fit-scale-inner"
        ref={inner}
        style={scale < 0.995 ? { transform: `scale(${scale})` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

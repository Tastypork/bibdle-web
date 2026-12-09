import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

function pack(heights: number[], available: number): number[][] {
  const groups: number[][] = [];
  let current: number[] = [];
  let used = 0;
  heights.forEach((height, index) => {
    if (current.length > 0 && used + height > available) {
      groups.push(current);
      current = [index];
      used = height;
    } else {
      current.push(index);
      used += height;
    }
  });
  if (current.length > 0) groups.push(current);
  return groups.length > 0 ? groups : [heights.map((_, index) => index)];
}

/**
 * Splits sections into pages that fit the frame. The frame does not scroll.
 * Text stays at its authored size. A section that cannot share a page gets its own.
 */
export function FitPages({ sections }: { sections: ReactNode[] }) {
  const frame = useRef<HTMLDivElement>(null);
  const measureHost = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [groups, setGroups] = useState<number[][]>([sections.map((_, index) => index)]);

  useLayoutEffect(() => {
    const root = frame.current;
    const host = measureHost.current;
    if (!root || !host) return;

    const run = () => {
      const nodes = [...host.querySelectorAll<HTMLElement>("[data-fit-section]")];
      const heights = nodes.map((node) => Math.ceil(node.getBoundingClientRect().height));
      const total = heights.reduce((sum, height) => sum + height, 0);
      const room = root.clientHeight;
      if (room < 24) return;
      const available = total <= room ? room : Math.max(room - 48, 24);
      const next = pack(heights, available - 2);
      setGroups((prev) => {
        const same = prev.length === next.length && prev.every((group, index) => group.join(",") === next[index]?.join(","));
        return same ? prev : next;
      });
    };

    run();
    const observer = new ResizeObserver(run);
    observer.observe(root);
    host.querySelectorAll("[data-fit-section]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [sections.length]);

  const safe = Math.min(page, Math.max(0, groups.length - 1));
  const visible = new Set(groups[safe] ?? []);

  return (
    <div className="fit-pages" ref={frame}>
      <div className="fit-measure" ref={measureHost} aria-hidden="true" inert>
        {sections.map((section, index) => (
          <div key={index} data-fit-section>
            {section}
          </div>
        ))}
      </div>
      <div className="fit-view">
        {sections.map((section, index) =>
          visible.has(index) ? (
            <div key={index} data-fit-section>
              {section}
            </div>
          ) : null,
        )}
      </div>
      {groups.length > 1 && (
        <nav className="pager" data-fit-pager aria-label="Pages">
          <button type="button" disabled={safe === 0} onClick={() => setPage(Math.max(0, safe - 1))}>
            Previous
          </button>
          <span>
            {safe + 1} of {groups.length}
          </span>
          <button type="button" disabled={safe >= groups.length - 1} onClick={() => setPage(safe + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

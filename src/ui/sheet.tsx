import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "./icons";
import { IconButton, cx } from "./kit";

const EXIT_MS = 180;

/**
 * A panel over the screen. On a phone it rises from the bottom and can be dragged down
 * by its header. On a wide screen it is a centered dialog, or a side panel for `side`.
 */
export function Sheet({
  label,
  title,
  onClose,
  children,
  footer,
  size = "auto",
  side = false,
  closeLabel = "Close",
  dismissible = true,
  className = "",
  testId,
}: {
  /** Spoken name of the dialog. */
  label: string;
  /** Visible heading. Left out for a sheet that draws its own top. */
  title?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Pinned under the scrolling content. */
  footer?: ReactNode;
  size?: "auto" | "tall" | "full";
  side?: boolean;
  closeLabel?: string;
  /** When false, only a button inside the sheet closes it. */
  dismissible?: boolean;
  className?: string;
  testId?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [drag, setDrag] = useState(0);
  const dragStart = useRef<{ y: number; at: number } | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const requestClose = useCallback(() => {
    if (closeTimer.current !== undefined) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const node = panel.current;
    // The panel takes focus unless something inside asks for it, so no button opens with a ring on it.
    const first = node?.querySelector<HTMLElement>("[data-autofocus]") ?? node;
    first?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && dismissible) {
        event.stopPropagation();
        requestClose();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex='-1'])")).filter(
        (item) => item.offsetParent !== null,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismissible, requestClose]);

  function onDragStart(event: React.PointerEvent<HTMLDivElement>) {
    if (!dismissible || event.pointerType === "mouse") return;
    if ((event.target as HTMLElement).closest("button, input")) return;
    dragStart.current = { y: event.clientY, at: event.timeStamp };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onDragMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    setDrag(Math.max(0, event.clientY - dragStart.current.y));
  }

  function onDragEnd(event: React.PointerEvent<HTMLDivElement>) {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;
    const moved = Math.max(0, event.clientY - start.y);
    const speed = moved / Math.max(1, event.timeStamp - start.at);
    if (moved > 110 || (moved > 40 && speed > 0.6)) requestClose();
    else setDrag(0);
  }

  return createPortal(
    <div className={cx("sheet-layer", side && "sheet-layer-side", closing && "is-closing")} onMouseDown={dismissible ? requestClose : undefined}>
      <div
        ref={panel}
        className={cx("sheet", `sheet-${size}`, side && "sheet-side", className)}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-testid={testId}
        style={drag > 0 ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {(title || dismissible) && (
          <div className="sheet-head" onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
            {dismissible && <span className="sheet-grip" aria-hidden="true" />}
            {title && <h2 className="sheet-title">{title}</h2>}
            {dismissible && <IconButton icon={<CloseIcon size={20} />} label={closeLabel} onClick={requestClose} />}
          </div>
        )}
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

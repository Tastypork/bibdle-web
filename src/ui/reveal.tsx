import { useEffect, useRef, useState } from "react";
import { art, type ArtId } from "../assets/manifest";
import type { Reveal } from "../api/types";
import { TextButton } from "./chrome";
import { FitScale } from "./fit-scale";

const LAYERS: Record<"solve" | "miss" | "all-five", ArtId[]> = {
  solve: ["E6.solve.burst", "E6.solve.burst-outline", "E6.solve.confetti", "E6.solve.guide-cheer"],
  miss: ["E6.miss.muted-burst", "E6.miss.burst-outline", "E6.miss.drizzle", "E6.miss.guide-sympathy"],
  "all-five": ["E6.all-five.burst", "E6.all-five.burst-outline", "E6.all-five.confetti", "E6.all-five.five-game-marks", "E6.all-five.guide-cheer"],
};

function layerClass(id: string): string {
  if (id.includes("burst") && !id.includes("outline") && !id.includes("muted")) return "layer burst";
  if (id.includes("muted")) return "layer muted";
  if (id.includes("outline")) return "layer outline";
  if (id.includes("confetti")) return "layer confetti";
  if (id.includes("drizzle")) return "layer drizzle";
  if (id.includes("guide")) return "layer guide";
  if (id.includes("marks")) return "layer marks";
  return "layer";
}

/** Burst and ring stay in the round frame. The guide is decoration outside it. */
export function revealPieces(kind: "solve" | "miss" | "all-five"): { frame: ArtId[]; guide: ArtId | null } {
  const layers = LAYERS[kind];
  return {
    frame: layers.filter((id) => !id.includes("guide")),
    guide: layers.find((id) => id.includes("guide")) ?? null,
  };
}

export function RevealStack({ kind, className = "" }: { kind: "solve" | "miss" | "all-five"; className?: string }) {
  return (
    <div className={`reveal-stack ${className}`} aria-hidden="true">
      {LAYERS[kind].map((id) => (
        <img key={id} className={layerClass(id)} src={art[id]} alt="" />
      ))}
    </div>
  );
}

export function useRevealPortrait(url: string | undefined, loadPortrait: (url: string) => Promise<Blob>): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!url) {
      setSrc(null);
      return;
    }
    let objectUrl = "";
    let cancel = false;
    loadPortrait(url)
      .then((blob) => {
        const next = URL.createObjectURL(blob);
        if (cancel) {
          URL.revokeObjectURL(next);
          return;
        }
        objectUrl = next;
        setSrc(next);
      })
      .catch(() => {
        if (!cancel) setSrc(null);
      });
    return () => {
      cancel = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = "";
      }
      setSrc(null);
    };
  }, [url, loadPortrait]);
  return src;
}

export function RevealDialog({
  reveal,
  solved,
  onContinue,
  loadPortrait,
}: {
  reveal: Reveal;
  solved: boolean;
  onContinue: () => void;
  loadPortrait: (url: string) => Promise<Blob>;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const kind = solved ? "solve" : "miss";
  const pieces = revealPieces(kind);
  const portrait = useRevealPortrait(reveal.portrait_url, loadPortrait);
  const under = pieces.frame.filter((id) => !id.includes("outline") && !id.includes("confetti") && !id.includes("drizzle"));
  const over = pieces.frame.filter((id) => id.includes("outline") || id.includes("confetti") || id.includes("drizzle"));
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>(".reveal-actions button")?.focus();
  }, []);
  return (
    <div className="modal-backdrop reveal-backdrop">
      <div ref={dialog} className="reveal-dialog" role="dialog" aria-modal="true" aria-label={solved ? "Solved" : "Answer"}>
        <FitScale className="reveal-scroll" watch={reveal.answer}>
          <div className="reveal-round">
            {under.map((id) => (
              <img key={id} className={layerClass(id)} src={art[id]} alt="" />
            ))}
            <div className="reveal-window">{portrait ? <img className="reveal-portrait" src={portrait} alt="" /> : null}</div>
            {over.map((id) => (
              <img key={id} className={layerClass(id)} src={art[id]} alt="" />
            ))}
            {pieces.guide ? <img className="reveal-guide" src={art[pieces.guide]} alt="" /> : null}
          </div>
          <h2 className="reveal-name">{reveal.answer}</h2>
          {reveal.description && <p className="reveal-desc">{reveal.description}</p>}
          {reveal.reference && <p className="reveal-ref">{reveal.reference}</p>}
          {reveal.emoji && (
            <ul className="emoji-meanings">
              {reveal.emoji.map((item) => (
                <li key={item.glyph}>
                  <span aria-hidden="true">{item.glyph}</span> {item.meaning}
                </li>
              ))}
            </ul>
          )}
        </FitScale>
        <div className="reveal-actions">
          <TextButton onClick={onContinue}>See your result</TextButton>
        </div>
      </div>
    </div>
  );
}

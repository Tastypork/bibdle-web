import { useEffect, useRef, useState } from "react";
import { art, type ArtId } from "../assets/manifest";
import type { Reveal } from "../api/types";
import { TextButton } from "./chrome";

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

export function RevealStack({ kind, className = "" }: { kind: "solve" | "miss" | "all-five"; className?: string }) {
  return (
    <div className={`reveal-stack ${className}`} aria-hidden="true">
      {LAYERS[kind].map((id) => (
        <img key={id} className={layerClass(id)} src={art[id]} alt="" />
      ))}
    </div>
  );
}

function PortraitFrame({
  url,
  answer,
  loadPortrait,
}: {
  url: string;
  answer: string;
  loadPortrait: (url: string) => Promise<Blob>;
}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let objectUrl = "";
    let cancel = false;
    loadPortrait(url)
      .then((blob) => {
        if (cancel) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (!cancel) setSrc(null);
      });
    return () => {
      cancel = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, loadPortrait]);
  if (!src) return <h2 className="reveal-name">{answer}</h2>;
  return (
    <div className="portrait-frame">
      <img className="portrait-photo" src={src} alt="" />
      <img className="portrait-art" src={art["E6.portraitFrame"]} alt="" />
      <p className="plaque">{answer}</p>
    </div>
  );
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
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>(".reveal-actions button")?.focus();
  }, []);
  return (
    <div className="modal-backdrop reveal-backdrop">
      <div ref={dialog} className="reveal-dialog" role="dialog" aria-modal="true" aria-label={solved ? "Solved" : "Answer"}>
        <div className="reveal-scroll">
          <RevealStack kind={solved ? "solve" : "miss"} />
          {reveal.portrait_url ? (
            <PortraitFrame url={reveal.portrait_url} answer={reveal.answer} loadPortrait={loadPortrait} />
          ) : (
            <h2 className="reveal-name">{reveal.answer}</h2>
          )}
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
        </div>
        <div className="reveal-actions">
          <TextButton onClick={onContinue}>See your result</TextButton>
        </div>
      </div>
    </div>
  );
}

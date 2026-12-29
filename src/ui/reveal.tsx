import { useEffect, useState } from "react";
import { art, type ArtId } from "../assets/manifest";
import type { Reveal } from "../api/types";
import type { GameId } from "../game/constants";
import { Button, ScrollArea } from "./kit";
import { Sheet } from "./sheet";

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

/** The whole burst picture with nothing in its window. Used where a row is completed. */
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

/** The round picture: the burst, the portrait in its window when there is one, and the sheep beside it. */
export function RevealRound({
  kind,
  portrait,
  initial,
  stall,
}: {
  kind: "solve" | "miss";
  portrait: string | null;
  initial?: string;
  /** Stall art for answers that have no portrait, such as a book. */
  stall?: string;
}) {
  const pieces = revealPieces(kind);
  const under = pieces.frame.filter((id) => !id.includes("outline") && !id.includes("confetti") && !id.includes("drizzle"));
  const over = pieces.frame.filter((id) => id.includes("outline") || id.includes("confetti") || id.includes("drizzle"));
  return (
    <div className="reveal-round" data-kind={kind} aria-hidden="true">
      {under.map((id) => (
        <img key={id} className={layerClass(id)} src={art[id]} alt="" />
      ))}
      <div className="reveal-window">
        {portrait ? (
          <img className="reveal-portrait" src={portrait} alt="" />
        ) : stall ? (
          <img className="reveal-stall" src={stall} alt="" />
        ) : initial ? (
          <span className="reveal-initial display">{initial}</span>
        ) : null}
      </div>
      {over.map((id) => (
        <img key={id} className={layerClass(id)} src={art[id]} alt="" />
      ))}
      {pieces.guide ? <img className="reveal-guide" src={art[pieces.guide]} alt="" /> : null}
    </div>
  );
}

/** What the answer was, with whatever the puzzle has to say about it. */
export function RevealFacts({ reveal }: { reveal: Reveal }) {
  return (
    <div className="reveal-facts">
      {reveal.description && <p className="reveal-desc">{reveal.description}</p>}
      {reveal.reference && <p className="reveal-ref">{reveal.reference}</p>}
      {reveal.emoji && reveal.emoji.length > 0 && (
        <ul className="emoji-meanings">
          {reveal.emoji.map((item) => (
            <li key={item.glyph}>
              <span className="emoji-glyph" aria-hidden="true">
                {item.glyph}
              </span>
              {item.meaning}
            </li>
          ))}
        </ul>
      )}
      {reveal.rounds && reveal.rounds.length > 0 && (
        <ol className="reveal-rounds">
          {reveal.rounds.map((round, index) => (
            <li key={index} data-correct={round.correct}>
              <img src={art[round.correct ? "C3b.right" : "C3b.wrong"]} alt={round.correct ? "Right." : "Wrong."} width={24} height={24} />
              <span>
                <strong>{round.source === "scripture" ? "Scripture" : "Shakespeare"}</strong>
                <q>{round.text}</q>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The moment the answer is shown. It covers the board, and one button leads on to the result. */
export function RevealSheet({
  game,
  reveal,
  solved,
  verdict,
  verdictLabel,
  onContinue,
  loadPortrait,
}: {
  game: GameId;
  reveal: Reveal;
  solved: boolean;
  /** One short line, such as "Solved in 3 guesses". */
  verdict: string;
  /** Spoken name when the visible verdict is only a mark, such as ✓. */
  verdictLabel?: string;
  onContinue: () => void;
  loadPortrait: (url: string) => Promise<Blob>;
}) {
  const portrait = useRevealPortrait(reveal.portrait_url, loadPortrait);
  // Scripture or Shakespeare has a score, not a name, so the score is the headline.
  const scored = game === "scripture-or-shakespeare";
  return (
    <Sheet
      label={solved ? "Solved" : "Answer"}
      onClose={onContinue}
      size="full"
      dismissible={false}
      className="reveal"
      testId="reveal"
      footer={
        <Button size="lg" full onClick={onContinue}>
          See your result
        </Button>
      }
    >
      <ScrollArea className="reveal-scroll" watch={reveal.answer}>
        <RevealRound
          kind={solved ? "solve" : "miss"}
          portrait={portrait}
          stall={reveal.portrait_url ? undefined : art[`B2.station.${game}.portrait` as ArtId]}
        />
        {scored ? (
          <h2 className="reveal-name">{verdict}</h2>
        ) : (
          <>
            <h2 className="reveal-name">{reveal.answer}</h2>
            <p className="reveal-verdict" aria-label={verdictLabel}>
              {verdict}
            </p>
          </>
        )}
        <RevealFacts reveal={reveal} />
      </ScrollArea>
    </Sheet>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AuthUser, BoxColor, GameState } from "../api/types";
import { ApiError, type BibdleApi } from "../api/client";
import { CHANNEL_NOTE, type ChannelShare } from "../game/channel";
import { copyShareText, finishShare, selectShareText, SHARE_NOTE, uploadActivityAttachment, type MomentBridge } from "../game/client-share";
import { currentMomentShare } from "../discord";
import type { GameId } from "../game/constants";
import { layoutCard, type CardModel } from "../share/card";
import { frameArt, renderCardBlob } from "../share/paint";
import { cardDescription, colorForState, resultLabel, rowsFromEntries, shareTextForDay, shareTextForGame } from "../share/model";
import { CopyIcon, RetryIcon, SaveIcon, ShareIcon } from "./icons";
import { Button } from "./kit";
import { HAPTIC, buzz } from "./motion";

/** Share to channel is switched off for now on every game result and the day card. */
const CHANNEL_SHARE = false;

export function gameCardModel(state: GameState, practice: boolean, user?: AuthUser, datePt?: string, dailyStreak?: number): CardModel {
  return {
    kind: practice ? "practice" : "game",
    game: state.game,
    puzzleNumber: state.puzzle_number,
    datePt,
    box: colorForState(state),
    result: resultLabel(state.game, state.entries, state.status),
    rows: rowsFromEntries(state.game, state.entries),
    playerName: practice ? undefined : user?.global_name ?? undefined,
    avatarUrl: practice ? null : user?.avatar_url,
    streak: practice ? undefined : state.streak?.daily?.current ?? dailyStreak,
  };
}

export function dayCardModel(input: {
  puzzleNumber: number | null;
  datePt?: string;
  boxes: (BoxColor | null)[];
  guesses?: (number | undefined)[];
  user?: AuthUser;
  streak?: number;
}): CardModel {
  return {
    kind: "day",
    game: "classic",
    puzzleNumber: input.puzzleNumber,
    datePt: input.datePt,
    boxes: input.boxes,
    result: "",
    rows: [],
    playerName: input.user?.global_name ?? undefined,
    avatarUrl: input.user?.avatar_url,
    streak: input.streak,
    guesses: input.guesses,
  };
}

export interface CardPicture {
  url: string | null;
  blob: Blob | null;
  failed: boolean;
  retry: () => void;
}

/** Draws the card to a picture. A card that cannot be drawn can be tried again. */
export function useCard(model: CardModel): CardPicture {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const signature = JSON.stringify({
    kind: model.kind,
    game: model.game,
    result: model.result,
    box: model.box,
    boxes: model.boxes,
    rows: model.rows,
    name: model.playerName,
    streak: model.streak,
    date: model.datePt,
    n: model.puzzleNumber,
  });

  useEffect(() => {
    let cancel = false;
    let objectUrl = "";
    setFailed(false);
    const ops = layoutCard(model).ops;
    renderCardBlob(ops, frameArt(model.kind, model.game), model.avatarUrl)
      .then((next) => {
        if (cancel) return;
        objectUrl = URL.createObjectURL(next);
        setBlob(next);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (cancel) return;
        setBlob(null);
        setUrl(null);
        setFailed(true);
      });
    return () => {
      cancel = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // The signature covers the fields the card draws. A retry bumps the attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, attempt]);

  return { url, blob, failed, retry: () => setAttempt((value) => value + 1) };
}

/** The card picture. While it is drawn a quiet frame holds its place. */
export function CardImage({ model, card }: { model: CardModel; card: CardPicture }) {
  return (
    <figure className="result-card" data-testid="result-card">
      {card.url ? (
        <img src={card.url} alt={cardDescription(model)} width={1200} height={1200} />
      ) : card.failed ? (
        <div className="card-failed" role="status">
          <p>Your card image is not ready. Your result is saved, and you can still copy the text.</p>
          <Button kind="secondary" size="sm" icon={<RetryIcon size={18} />} onClick={card.retry}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="card-wait" role="status">
          Drawing your card
        </div>
      )}
    </figure>
  );
}

/**
 * The share buttons, pinned under the result. In a server the first one posts to the channel.
 * The share text is only put on screen when the browser will not copy it.
 */
export function ShareBar({
  model,
  card,
  shareText,
  channel,
  api,
  lead,
}: {
  model: CardModel;
  card: CardPicture;
  shareText: string;
  channel: ChannelShare;
  api?: BibdleApi;
  /** A button that leads the bar, ahead of sharing. */
  lead?: ReactNode;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shareTextRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (manual) selectShareText(shareTextRef.current);
  }, [manual]);

  function note(step: keyof typeof SHARE_NOTE) {
    setManual(step === "manual");
    setStatus(SHARE_NOTE[step]);
    if (step !== "manual") buzz(HAPTIC.tap);
  }

  async function copy() {
    const copied = await copyShareText(shareText);
    note(copied === "copied" ? "clipboard" : "manual");
  }

  function momentBridge(image: Blob): MomentBridge | null {
    const session = currentMomentShare();
    if (!session) return null;
    return {
      upload: () => uploadActivityAttachment(session.accessToken, image),
      open: session.open,
    };
  }

  function save() {
    if (!card.blob || !card.url) return;
    const link = document.createElement("a");
    link.href = card.url;
    link.download = model.kind === "day" ? "bibdle-day.png" : `bibdle-${model.game}.png`;
    link.click();
  }

  async function share() {
    if (!card.blob || !api || sharing) return;
    setSharing(true);
    try {
      const response = await api.share(model.kind === "day" ? "day" : model.game, card.blob);
      const session = currentMomentShare();
      const step = await finishShare({
        response,
        platform: session?.platform,
        moment: momentBridge(card.blob),
        copy: () => copyShareText(shareText),
      });
      note(step);
    } catch (error) {
      setManual(false);
      if (error instanceof ApiError && error.code === "no_guild") setStatus(CHANNEL_NOTE);
      else setStatus(error instanceof Error ? error.message : "The channel share failed.");
    } finally {
      setSharing(false);
    }
  }

  const toChannel = CHANNEL_SHARE && channel === "ready";
  return (
    <div className="share-bar">
      {(status || (CHANNEL_SHARE && channel === "dm")) && (
        <p className="share-note" role="status">
          {status ?? CHANNEL_NOTE}
        </p>
      )}
      {manual && (
        <pre ref={shareTextRef} className="share-text" tabIndex={0}>
          {shareText}
        </pre>
      )}
      {lead}
      {toChannel && (
        <Button kind={lead ? "secondary" : "primary"} full icon={<ShareIcon size={20} />} disabled={!card.blob || sharing} onClick={() => void share()}>
          Share to channel
        </Button>
      )}
      <div className="share-pair">
        <Button kind={toChannel || lead ? "secondary" : "primary"} icon={<SaveIcon size={20} />} disabled={!card.blob} onClick={save}>
          Save image
        </Button>
        <Button kind="secondary" icon={<CopyIcon size={20} />} onClick={() => void copy()}>
          Copy text
        </Button>
      </div>
    </div>
  );
}

export function shareFor(state: GameState, practice: boolean): string {
  return shareTextForGame(state, practice);
}

export function dayShare(puzzleNumber: number | null, boxes: (BoxColor | null)[]): string {
  return shareTextForDay(puzzleNumber, boxes);
}

export type { GameId };

import { useEffect, useRef, useState } from "react";
import type { AuthUser, BoxColor, GameState } from "../api/types";
import { ApiError, type BibdleApi } from "../api/client";
import { CHANNEL_NOTE, type ChannelShare } from "../game/channel";
import { copyShareText, finishShare, selectShareText, SHARE_NOTE, uploadActivityAttachment, type MomentBridge } from "../game/client-share";
import { currentMomentShare } from "../discord";
import type { GameId } from "../game/constants";
import { art } from "../assets/manifest";
import { layoutCard, type CardModel } from "../share/card";
import { frameArt, renderCardBlob } from "../share/paint";
import { cardDescription, resultLabel, rowsFromEntries, shareTextForDay, shareTextForGame } from "../share/model";
import { TextButton } from "./chrome";

export function gameCardModel(state: GameState, practice: boolean, user?: AuthUser, datePt?: string): CardModel {
  return {
    kind: practice ? "practice" : "game",
    game: state.game,
    puzzleNumber: state.puzzle_number,
    datePt,
    box: state.box ?? null,
    result: resultLabel(state.game, state.entries, state.status),
    rows: rowsFromEntries(state.game, state.entries),
    playerName: practice ? undefined : user?.global_name ?? undefined,
    avatarUrl: practice ? null : user?.avatar_url,
    streak: practice ? undefined : state.streak?.game?.current,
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

export function ResultCard({
  model,
  shareText,
  channel,
  api,
}: {
  model: CardModel;
  shareText: string;
  channel: ChannelShare;
  api?: BibdleApi;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const shareTextRef = useRef<HTMLPreElement>(null);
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

  async function copy() {
    const copied = await copyShareText(shareText);
    if (copied === "manual") selectShareText(shareTextRef.current);
    setStatus(copied === "copied" ? SHARE_NOTE.clipboard : SHARE_NOTE.manual);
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
    if (!blob || !url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = model.kind === "day" ? "bibdle-day.png" : `bibdle-${model.game}.png`;
    link.click();
  }

  async function share() {
    if (!blob || !api) return;
    try {
      const response = await api.share(model.kind === "day" ? "day" : model.game, blob);
      const session = currentMomentShare();
      const step = await finishShare({
        response,
        platform: session?.platform,
        moment: momentBridge(blob),
        copy: () => copyShareText(shareText),
      });
      if (step === "manual") selectShareText(shareTextRef.current);
      setStatus(SHARE_NOTE[step]);
    } catch (error) {
      if (error instanceof ApiError && error.code === "no_guild") {
        setStatus(CHANNEL_NOTE);
        return;
      }
      setStatus(error instanceof Error ? error.message : "The channel share failed.");
    }
  }

  return (
    <figure className="result-card" data-testid="result-card">
      {url ? (
        <img src={url} alt={cardDescription(model)} />
      ) : failed ? (
        <div className="card-failed" role="status">
          <p>Your card image is not ready. Your result is saved, and you can still copy the text.</p>
          <TextButton kind="secondary" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </TextButton>
        </div>
      ) : (
        <p>Drawing your card…</p>
      )}
      <figcaption className="card-actions">
        <TextButton onClick={save} disabled={!blob}>
          <img src={art["E4.save"]} alt="" /> Save image
        </TextButton>
        <TextButton kind="secondary" onClick={() => void copy()}>
          <img src={art["E4.copy"]} alt="" /> Copy text
        </TextButton>
        {channel === "ready" && (
          <TextButton kind="secondary" onClick={() => void share()}>
            <img src={art["E4.share"]} alt="" /> Share to channel
          </TextButton>
        )}
        {channel === "dm" && <p className="share-note">{CHANNEL_NOTE}</p>}
        {status && (
          <p className="share-note" role="status">
            {status}
          </p>
        )}
      </figcaption>
      <pre ref={shareTextRef} className="share-text" tabIndex={0}>
        {shareText}
      </pre>
    </figure>
  );
}

export function shareFor(state: GameState, practice: boolean): string {
  return shareTextForGame(state, practice);
}

export function dayShare(puzzleNumber: number | null, boxes: (BoxColor | null)[]): string {
  return shareTextForDay(puzzleNumber, boxes);
}

export type { GameId };

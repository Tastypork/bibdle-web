import { useEffect, useState } from "react";
import type { AuthUser, BoxColor, GameState } from "../api/types";
import { ApiError, type BibdleApi } from "../api/client";
import { CHANNEL_NOTE, type ChannelShare } from "../game/channel";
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
  onNote,
}: {
  model: CardModel;
  shareText: string;
  channel: ChannelShare;
  api?: BibdleApi;
  onNote: (message: string) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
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
    const ops = layoutCard(model).ops;
    renderCardBlob(ops, frameArt(model.kind, model.game), model.avatarUrl)
      .then((next) => {
        if (cancel) return;
        objectUrl = URL.createObjectURL(next);
        setBlob(next);
        setUrl(objectUrl);
      })
      .catch(() => onNote("The card could not be drawn."));
    return () => {
      cancel = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // The signature covers the fields the card draws.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareText);
      onNote("Share text copied.");
    } catch {
      onNote("Copy was blocked. Select the text instead.");
    }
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
      await api.share(model.kind === "day" ? "day" : model.game, blob);
      onNote("Shared to the channel.");
    } catch (error) {
      if (error instanceof ApiError && error.code === "no_guild") {
        onNote(CHANNEL_NOTE);
        return;
      }
      onNote(error instanceof Error ? error.message : "The channel share failed.");
    }
  }

  return (
    <figure className="result-card" data-testid="result-card">
      {url ? <img src={url} alt={cardDescription(model)} /> : <p>Drawing your card…</p>}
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
      </figcaption>
      <pre className="share-text">{shareText}</pre>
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

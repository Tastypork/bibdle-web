export type BoardPhase = "play" | "reveal" | "review";

/** A game loaded already finished is a review. A finish that just happened reveals first. */
export function phaseFor(status: string, justFinished: boolean): BoardPhase {
  if (status !== "finished") return "play";
  return justFinished ? "reveal" : "review";
}

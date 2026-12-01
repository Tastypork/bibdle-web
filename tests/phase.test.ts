import { describe, expect, it } from "vitest";
import { phaseFor } from "../src/game/phase";

describe("game phase", () => {
  it("keeps an open game in play, reveals a finish that just happened, and reviews a relaunch", () => {
    expect(phaseFor("in_progress", false)).toBe("play");
    expect(phaseFor("not_started", false)).toBe("play");
    expect(phaseFor("finished", true)).toBe("reveal");
    expect(phaseFor("finished", false)).toBe("review");
  });
});

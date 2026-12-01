import { describe, expect, it } from "vitest";
import { ApiError, normalizeFeedback } from "../src/api/client";

describe("v0.2 feedback", () => {
  it("keeps a typed verse tile and rejects an untyped trait map", () => {
    expect(normalizeFeedback({ type: "verse", book: "Romans", color: "white", arrow: "up" })).toEqual({
      type: "verse",
      book: "Romans",
      color: "white",
      arrow: "up",
    });
    expect(normalizeFeedback({ type: "quote", correct: false })).toEqual({ type: "quote", correct: false });
    expect(normalizeFeedback({ type: "scripture-or-shakespeare", correct: true, source: "shakespeare" }).type).toBe(
      "scripture-or-shakespeare",
    );
    expect(() => normalizeFeedback({ testament: { value: "Old", color: "green" } })).toThrow(ApiError);
    expect(() => normalizeFeedback({ type: "mark", correct: true })).toThrow(ApiError);
    expect(() => normalizeFeedback({ type: "verse", tile: { value: "John", color: "green" } })).toThrow(ApiError);
  });
});

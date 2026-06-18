import { describe, expect, it } from "vitest";
import { ANIMATION } from "./animations";

describe("animations config", () => {
  it("exports dice roll duration and piece move duration", () => {
    expect(ANIMATION.diceRollDuration).toBe(0.5);
    expect(ANIMATION.pieceMoveDuration).toBe(0.4);
  });

  it("exports easing arrays of length 4", () => {
    expect(ANIMATION.pieceMoveEasing).toHaveLength(4);
    expect(ANIMATION.defaultEasing).toHaveLength(4);
  });
});

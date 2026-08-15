import { describe, expect, it } from "vitest";
import { applyCardEffect } from "./cards.js";

function createState(position = 0, money = 1_500) {
  return {
    players: [
      {
        id: "player-1",
        name: "Игрок 1",
        position,
        money,
        getOutOfJailFreeCards: 0,
        inJail: false,
        jailTurns: 0,
        bankrupt: false,
      },
    ],
    boardState: {},
  };
}

describe("server card movement invariants", () => {
  it("sends a player to jail without awarding the start reward", () => {
    const initial = createState(35, 1_500);
    const next = applyCardEffect(
      initial,
      { type: "goToJail" },
      "player-1",
    );

    expect(next.players[0]).toMatchObject({
      position: 10,
      money: 1_500,
      inJail: true,
      jailTurns: 0,
    });
    expect(initial.players[0]).toMatchObject({
      position: 35,
      money: 1_500,
      inJail: false,
    });
  });

  it("still awards the start reward for a normal forward moveTo wrap", () => {
    const next = applyCardEffect(
      createState(35, 1_500),
      { type: "moveTo", cellIndex: 1 },
      "player-1",
    );

    expect(next.players[0]).toMatchObject({
      position: 1,
      money: 1_700,
      inJail: false,
    });
  });
});

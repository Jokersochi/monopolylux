import { GO_PASS_REWARD } from "@/constants/rules";
import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "./gameStore";

function prepareChance(cardId: string, position: number, money: number) {
  const current = useGameStore.getState();
  const players = current.players.map((player, index) =>
    index === 0
      ? {
          ...player,
          position,
          money,
          inJail: false,
          jailTurns: 0,
          bankrupt: false,
        }
      : player,
  );

  useGameStore.setState({
    players,
    currentPlayerIndex: 0,
    phase: "cellAction",
    pendingAction: { type: "chance", cardId },
    lastDice: null,
    doublesCount: 0,
    gameMode: "classic",
    gameSettings: {
      goPassReward: GO_PASS_REWARD,
      speedMode: "classic",
      turnTimeLimitSeconds: 0,
    },
  });
}

describe("client card movement invariants", () => {
  beforeEach(() => {
    useGameStore.getState().reset();
  });

  it("sends a player to jail without awarding the start reward", () => {
    prepareChance("c6", 35, 1_500);

    useGameStore.getState().resolveChanceOrChest();

    const player = useGameStore
      .getState()
      .players.find((candidate) => candidate.id === "1");

    expect(player).toMatchObject({
      position: 10,
      money: 1_500,
      inJail: true,
      jailTurns: 0,
    });
  });

  it("still awards the configured reward when a normal card crosses start", () => {
    prepareChance("c1", 35, 1_500);

    useGameStore.getState().resolveChanceOrChest();

    const player = useGameStore
      .getState()
      .players.find((candidate) => candidate.id === "1");

    expect(player).toMatchObject({
      position: 0,
      money: 1_500 + GO_PASS_REWARD,
      inJail: false,
    });
  });
});

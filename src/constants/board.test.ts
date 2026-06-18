import { describe, expect, it } from "vitest";
import { BOARD_CELLS, CELL_GRID_MAP } from "./board";

describe("board constants", () => {
  it("has 36 cells", () => {
    expect(BOARD_CELLS).toHaveLength(36);
  });

  it("has 36 grid positions", () => {
    expect(CELL_GRID_MAP).toHaveLength(36);
  });

  it("first cell is go (start)", () => {
    expect(BOARD_CELLS[0].type).toBe("go");
  });

  it("cell ids match indices", () => {
    BOARD_CELLS.forEach((cell, i) => {
      expect(cell.id).toBe(i);
    });
  });
});

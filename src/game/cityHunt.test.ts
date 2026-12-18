import { describe, expect, it } from "vitest";
import { huntRouteCount, recordCityFind } from "./cityHunt";

describe("Szlak Tropiciela", () => {
  it("counts distinct locations and awards at most one stamp per week", () => {
    let progress = recordCityFind({ found: [], route: [], stamps: 0 }, { day: 22005, index: 0 });
    progress = recordCityFind(progress, { day: 22006, index: 2 });
    expect(huntRouteCount(progress, 22006)).toBe(1);
    progress = recordCityFind(progress, { day: 22007, index: 1 });
    progress = recordCityFind(progress, { day: 22008, index: 6 });
    expect(progress.stamps).toBe(1);
    expect(recordCityFind(progress, { day: 22008, index: 7 })).toBe(progress);
    progress = recordCityFind(progress, { day: 22009, index: 7 });
    expect(progress.stamps).toBe(1);
    expect(huntRouteCount(progress, 22012)).toBe(0);
    expect(recordCityFind(progress, { day: 22012, index: 8 })).toMatchObject({
      found: [0, 2, 1, 6, 7, 8], route: [8], stamps: 1,
    });
  });
});

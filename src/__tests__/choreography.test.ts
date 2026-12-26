import {
  CHAPTER_COUNT,
  DEFENDER_COUNT,
  PENALTY_SPOT,
  ballAt,
  cameraAt,
  defenderSpot,
  defenderTime,
  heroAt,
} from "@/components/match/choreography";
import { projectData } from "@/data/projects";

describe("match choreography", () => {
  it("has one defender per project", () => {
    expect(DEFENDER_COUNT).toBe(projectData.length);
  });

  it("never teleports the ball or the player", () => {
    const step = 0.002;
    for (let t = 0; t < CHAPTER_COUNT; t += step) {
      const a = ballAt(t);
      const b = ballAt(t + step);
      const moved = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (moved > 0.6) throw new Error(`ball jumps ${moved.toFixed(2)}m at t=${t.toFixed(3)}`);
      const p = heroAt(t);
      const q = heroAt(t + step);
      expect(Math.hypot(q[0] - p[0], q[1] - p[1])).toBeLessThan(0.5);
    }
  });

  it("keeps the ball on or above the grass and the camera finite", () => {
    for (let t = 0; t <= CHAPTER_COUNT; t += 0.01) {
      expect(ballAt(t)[1]).toBeGreaterThan(0.1);
      expect(cameraAt(t).position.every(Number.isFinite)).toBe(true);
    }
  });

  it("goes round every defender, not through him", () => {
    for (let k = 0; k < DEFENDER_COUNT; k++) {
      const [x, z] = defenderSpot(k);
      const [hx, hz] = heroAt(defenderTime(k));
      const gap = Math.hypot(hx - x, hz - z);
      expect(gap).toBeGreaterThan(0.9);
      expect(gap).toBeLessThan(2);
    }
  });

  it("finishes with the ball on the penalty spot", () => {
    const [x, , z] = ballAt(11.5);
    expect([x, z]).toEqual(PENALTY_SPOT);
  });
});

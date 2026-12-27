import {
  CHAPTER_COUNT,
  CUTS,
  DEFENDER_COUNT,
  END,
  HOLDS,
  LANE_STEP,
  PENALTY_SPOT,
  ballAt,
  cameraAt,
  defenderSpot,
  defenderTime,
  heroAt,
  laneAt,
} from "@/components/match/tape";
import { Penalty, RUN_UP } from "@/components/match/penalty";

describe("the match tape", () => {
  it("has a rest for every chapter", () => {
    expect(HOLDS).toHaveLength(CHAPTER_COUNT);
  });

  it("tells the others where the ball is going, never across a cut", () => {
    for (let t = 0; t < END; t += 0.05) {
      const lane = laneAt(t);
      const cut = CUTS.find((c) => c > t) ?? Infinity;
      lane.forEach((at, i) => {
        const [x, y, z] = ballAt(Math.min(t + i * LANE_STEP, cut - 0.01));
        if (y < 0.9) expect(at).toEqual([x, z]);
        else expect(at).toBeNull();
      });
    }
  });

  it("keeps the ball and the runner to speeds people can manage", () => {
    const step = 0.004;
    for (let t = 0; t < END; t += step) {
      if (CUTS.some((cut) => t < cut && t + step >= cut)) continue;
      const a = ballAt(t);
      const b = ballAt(t + step);
      const ball = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step;
      if (ball > 36) throw new Error(`ball at ${ball.toFixed(0)} m/s, t=${t.toFixed(2)}`);
      const p = heroAt(t);
      const q = heroAt(t + step);
      const run = Math.hypot(q[0] - p[0], q[1] - p[1]) / step;
      if (run > 11) throw new Error(`runner at ${run.toFixed(0)} m/s, t=${t.toFixed(2)}`);
    }
  });

  it("keeps the ball on or above the grass and the camera finite", () => {
    for (let t = 0; t <= END; t += 0.02) {
      if (ballAt(t)[1] < 0.1) throw new Error(`ball underground at ${t}`);
      if (!cameraAt(t).position.every(Number.isFinite))
        throw new Error(`camera lost at ${t}`);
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
    const [x, , z] = ballAt(END);
    expect([x, z]).toEqual(PENALTY_SPOT);
  });

  it("shows the taker waiting for the penalty, clear of the words", () => {
    const { position, target } = cameraAt(END);
    const [x, z] = heroAt(END);
    const ahead = Math.atan2(target[2] - position[2], target[0] - position[0]);
    const him = Math.atan2(z - position[2], x - position[0]);
    const degrees = ((him - ahead) * 180) / Math.PI;
    // Half the picture is about 25 degrees wide on a laptop.
    expect(degrees).toBeLessThan(-3);
    expect(degrees).toBeGreaterThan(-14);
  });
});

describe("the penalty", () => {
  const play = (shot: Penalty, keeper: Parameters<Penalty["update"]>[1]) => {
    for (let s = 0; s < RUN_UP + 3; s += 1 / 60) shot.update(1 / 60, keeper);
    return shot.result;
  };

  it("goes in when nobody is in the way", () => {
    const shot = new Penalty({ y: 1.2, z: 2.4 }, 0.6, 0);
    expect(play(shot, [])).toBe("goal");
    expect(shot.net).not.toBeNull();
  });

  it("is saved when the keeper's hands are on the ball's line", () => {
    const wall = [{ at: [52, 1.2, 2.4] as [number, number, number], reach: 1, hand: true }];
    expect(play(new Penalty({ y: 1.2, z: 2.4 }, 0.6, 0), wall)).toBe("save");
  });
});

import type { ShotResult } from "./penalty";

/** One filmed penalty: where it starts, where the referee has made up his mind. */
export type Clip = { result: ShotResult; side: number; from: number; call: number; to: number };
export type Cuts = {
  /** Each chapter's way in, and the pause it goes round in, in seconds of film. */
  plays: [number, number][];
  holds: [number, number][];
  /** Where a wipe sets off. */
  wipes: number[];
  shots: Clip[];
  /** The goal in the last picture: left, top, right, bottom, as shares of it. */
  goal: [number, number, number, number];
};

/** Written by the film cutter; see film.ts. */
export const FILM: Record<"day" | "night", Cuts> = {
  day: {
    plays: [[0.008, 0], [9.542, 17.367], [26.308, 32.867], [41.642, 45.733], [54.475, 58.567], [67.308, 71.4], [80.142, 84.233], [92.975, 97.067], [105.642, 109.9], [119.442, 124.867], [133.042, 141.133], [149.975, 157.833]],
    holds: [[1.408, 9.4], [18.775, 26.167], [34.275, 41.5], [47.208, 54.333], [59.975, 67.167], [72.875, 80], [85.642, 92.833], [98.475, 105.5], [111.308, 119.3], [126.475, 132.9], [142.542, 149.833], [158.842, 165.767]],
    wipes: [11.133, 26.7, 157],
    shots: [
      { result: "goal", side: -1, from: 165.908, call: 167.267, to: 170 },
      { result: "goal", side: 1, from: 170.142, call: 171.5, to: 174.233 },
      { result: "save", side: -1, from: 174.375, call: 176.1, to: 178.767 },
      { result: "save", side: 1, from: 178.908, call: 180.633, to: 183.3 },
      { result: "miss", side: 0, from: 183.442, call: 184.9, to: 187.567 },
    ],
    goal: [0.056, 0.241, 0.944, 0.496],
  },
  night: {
    plays: [[0.008, 0], [9.542, 17.367], [26.242, 32.8], [41.708, 45.8], [54.542, 58.633], [67.542, 71.633], [81.142, 85.233], [93.508, 97.6], [106.142, 110.4], [119.875, 125.3], [133.342, 141.433], [150.775, 158.633]],
    holds: [[0.742, 9.4], [18.708, 26.1], [34.075, 41.567], [47.208, 54.4], [60.042, 67.4], [73.042, 81], [86.442, 93.367], [99.008, 106], [111.808, 119.733], [126.908, 133.2], [142.842, 150.633], [159.975, 167.467]],
    wipes: [11.133, 26.633, 157.8],
    shots: [
      { result: "goal", side: -1, from: 167.608, call: 168.967, to: 171.7 },
      { result: "goal", side: 1, from: 171.842, call: 173.2, to: 175.933 },
      { result: "save", side: -1, from: 176.075, call: 177.8, to: 180.467 },
      { result: "save", side: 1, from: 180.608, call: 182.333, to: 185 },
      { result: "miss", side: 0, from: 185.142, call: 186.6, to: 189.267 },
    ],
    goal: [0.056, 0.241, 0.944, 0.496],
  },
};

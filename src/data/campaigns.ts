/**
 * Every project gets an advert. The pictures are made from the live products:
 * their own screens, cards and controls, staged on a coloured set and cut into
 * pieces so each one can move. Positions are percentages of a 960 × 1000 box.
 */
export type Piece = {
  /** Left, top, width in %, then the picture's own size in pixels. */
  box: readonly [number, number, number, number, number];
  /** How far it drifts when the pointer moves: nearer things drift more. */
  depth: number;
  /** Where it comes in from: across, down (in % of the box) and turn. */
  from: readonly [number, number, number];
  idle?: string;
};
export type Campaign = {
  key: string;
  slogan: string;
  /** The colour of its tab on the pitchside boards, and the text on it. */
  light: string;
  ink: string;
  /** The deepest colour of the set, for the case study's bands. */
  deep: string;
  pieces: Piece[];
};

const shrink =
  (k: number, x: number, y: number) =>
  ([l, t, w, iw, ih]: Piece["box"]): Piece["box"] =>
    [l * k + x, t * k + y, w * k, iw, ih];
const board = shrink(0.86, 17, 9);

/** In the same order as the projects. */
export const campaigns: Campaign[] = [
  {
    key: "panda",
    slogan: "Somebody should fund that.",
    light: "#35d79a",
    ink: "#04261a",
    deep: "#064e3b",
    pieces: [
      { box: [9.24, 7.38, 89.84, 1380, 1440], depth: 0.4, from: [0, 60, 0] },
      { box: [9.38, 54.62, 88.74, 1363, 844], depth: 0.8, from: [0, 70, 0] },
      { box: [22.27, 49.38, 63.93, 982, 222], depth: 0.8, from: [0, 70, 0] },
      { box: [-9.83, 67.25, 41.8, 642, 457], depth: 1.7, from: [-50, 20, -30], idle: "float" },
      { box: [27.34, 73.31, 41.41, 636, 432], depth: 2.1, from: [0, 50, 16], idle: "float" },
      { box: [62.17, 65.25, 41.93, 644, 463], depth: 1.8, from: [50, 20, 30], idle: "float" },
    ],
  },
  {
    key: "kidraw",
    slogan: "Think with your hands.",
    light: "#a98bff",
    ink: "#1c0a55",
    deep: "#3c1c9c",
    pieces: [
      { box: [28.32, 8.81, 75.33, 1157, 955], depth: 0.6, from: [60, -30, 24] },
      { box: [-3.19, 23.12, 72.07, 1107, 1280], depth: 1.2, from: [-30, 80, -22] },
      { box: [86.98, 23.31, 15.1, 232, 206], depth: 1, from: [30, -10, 0], idle: "wander" },
      { box: [46.48, 72.19, 54.95, 844, 491], depth: 2.4, from: [70, 40, 12], idle: "draw" },
    ],
  },
  {
    key: "skill",
    slogan: "Stuck? Take the bridge.",
    light: "#5cc4e8",
    ink: "#03283a",
    deep: "#0b4f6b",
    pieces: [
      { box: [-129.3, 9.5, 260.55, 2300, 832], depth: 0.3, from: [0, 30, 0] },
      { box: [-5.86, 62.56, 32.23, 495, 399], depth: 1, from: [0, -80, -12], idle: "sway" },
      { box: [19.73, 54.94, 31.77, 488, 378], depth: 1, from: [0, -80, 10], idle: "sway" },
      { box: [45.05, 54.94, 31.71, 487, 378], depth: 1, from: [0, -80, -10], idle: "sway" },
      { box: [70.18, 62.56, 32.16, 494, 399], depth: 1, from: [0, -80, 12], idle: "sway" },
    ],
  },
  {
    key: "kanban",
    slogan: "Move a card. Everyone sees it.",
    light: "#8b90ff",
    ink: "#120e4d",
    deep: "#1f1a78",
    pieces: [
      { box: board([-38.15, 11.88, 163.09, 1500, 879]), depth: 0.5, from: [50, 40, 0] },
      { box: board([23.11, 21.5, 49.35, 758, 503]), depth: 1.3, from: [20, -60, 0], idle: "drag" },
      { box: board([67.19, 44.88, 20.64, 317, 174]), depth: 1.6, from: [40, 0, 0], idle: "drag" },
      { box: board([23.83, 60.69, 22.85, 351, 173]), depth: 1.6, from: [-30, 40, 0], idle: "wander" },
    ],
  },
  {
    key: "stream",
    slogan: "Your Wi-Fi is the cable.",
    light: "#ffa066",
    ink: "#3d1202",
    deep: "#9a3412",
    pieces: [
      { box: [-7.55, 31.75, 75.52, 1160, 907], depth: 0.7, from: [-60, 10, -8] },
      { box: [15.23, 9, 42.12, 647, 342], depth: 0.5, from: [0, 10, 0] },
      { box: [43.29, 11.38, 55.4, 851, 1515], depth: 1.5, from: [40, 70, 16] },
      { box: [33.53, 2.38, 20.44, 314, 357], depth: 2.2, from: [-10, 30, -20], idle: "fly" },
    ],
  },
  {
    key: "scoop",
    slogan: "Flag it while they’re still talking.",
    light: "#fc5ca0",
    ink: "#2b0516",
    deep: "#1d1440",
    pieces: [
      { box: [19.79, 6.94, 52.28, 803, 1519], depth: 1.2, from: [0, 90, -8] },
      { box: [9.11, 34.06, 14.19, 218, 373], depth: 0.5, from: [0, -50, 20], idle: "flutter" },
      { box: [75.52, 42.19, 15.95, 245, 421], depth: 0.5, from: [0, -50, 20], idle: "flutter" },
      { box: [92.71, 34.31, 12.96, 199, 341], depth: 0.5, from: [0, -50, 20], idle: "flutter" },
    ],
  },
];
/** StreamShare's dotted line passes behind the phone, so it sits lower in the pile. */
export const pieceFile = (campaign: Campaign, index: number) => {
  const order = campaign.key === "stream" ? [0, 2, 1, 3] : null;
  return `/campaigns/${campaign.key}-${order ? order[index] : index}.webp`;
};
export const plateFile = (campaign: Campaign) => `/campaigns/${campaign.key}-plate.webp`;

/** ScoopCast's sound wave: bar heights out of 1000. The flags stand on three. */
export const WAVE = Array.from({ length: 27 }, (_, i) => {
  const u = i / 29;
  const shape =
    Math.sin(u * 5.1 + 0.5) * 0.62 + Math.sin(u * 13.7) * 0.26 + Math.sin(u * 29) * 0.12;
  const swell = 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15));
  return Math.round(60 + 430 * Math.abs(shape) * swell);
});
export const FLAGGED = [4, 20, 24];

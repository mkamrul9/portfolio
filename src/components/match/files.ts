/** What the players are made of, in public/match, listed so it can load early. */
export const SQUAD_FILES = [
  "squad.bin",
  "kit-shade.webp",
  "kit-trim.webp",
  ...["hero", "a", "b", "c"].flatMap((name) => [`${name}-skin.webp`, `${name}-hair.webp`]),
];

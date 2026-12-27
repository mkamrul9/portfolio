/**
 * Phones have no console to look into. Add ?why to the address and the match
 * writes on the screen, and nowhere else, how far the 3D got and what stopped it.
 */
export function openReport(field: HTMLElement) {
  if (!new URLSearchParams(window.location.search).has("why"))
    return { on: false, note: () => {}, close: () => {} };
  const sheet = document.createElement("pre");
  sheet.className = "match-why";
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  const lines = [
    navigator.userAgent,
    `screen ${window.innerWidth}×${window.innerHeight} at ${window.devicePixelRatio}, ${navigator.hardwareConcurrency ?? "?"} cores, ${deviceMemory ?? "?"} GB`,
    `WebGL 2 ${"WebGL2RenderingContext" in window ? "known" : "unknown"} to this browser`,
  ];
  const write = () => {
    sheet.textContent = lines.join("\n");
  };
  write();
  field.append(sheet);
  return {
    on: true,
    note(line: string) {
      lines.push(`${(performance.now() / 1000).toFixed(1)} s  ${line}`);
      write();
    },
    close: () => sheet.remove(),
  };
}

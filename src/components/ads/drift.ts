/**
 * The set shifts a little with the pointer: writes --px and --py, from -1 to 1
 * across the element, and only works while there is somewhere left to go.
 */
export function followPointer(stage: HTMLElement) {
  let [x, y, toX, toY] = [0, 0, 0, 0];
  let frame = 0;
  const settle = () => {
    x += (toX - x) * 0.09;
    y += (toY - y) * 0.09;
    stage.style.setProperty("--px", x.toFixed(4));
    stage.style.setProperty("--py", y.toFixed(4));
    const left = Math.abs(toX - x) + Math.abs(toY - y);
    frame = left > 0.002 ? requestAnimationFrame(settle) : 0;
  };
  const point = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const box = stage.getBoundingClientRect();
    toX = ((event.clientX - box.left) / box.width) * 2 - 1;
    toY = ((event.clientY - box.top) / box.height) * 2 - 1;
    if (!frame) frame = requestAnimationFrame(settle);
  };
  stage.addEventListener("pointermove", point);
  return () => {
    cancelAnimationFrame(frame);
    stage.removeEventListener("pointermove", point);
  };
}

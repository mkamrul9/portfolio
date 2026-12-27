"use client";

import { useEffect, useRef } from "react";
import { FLAGGED, WAVE } from "@/data/campaigns";

/**
 * ScoopCast's sound wave, drawn on one canvas. Bars grow in from the left,
 * then keep moving, all but the three that carry a flag.
 */
export default function SoundWave() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const pen = el.getContext("2d");
    const ad = el.closest<HTMLElement>(".ad");
    if (!pen || !ad) return;
    const stage = ad.closest<HTMLElement>(".ads-stage");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let began = 0;
    let seen = false;

    const draw = (seconds: number) => {
      const scale = el.width / 1100;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, 1100, 560);
      const ink = pen.createLinearGradient(0, 60, 0, 560);
      ink.addColorStop(0, "#fc5ca0");
      ink.addColorStop(0.7, "#7c5cfc");
      ink.addColorStop(1, "#7c5cfc00");
      pen.fillStyle = ink;
      pen.beginPath();
      WAVE.forEach((tall, i) => {
        const grown = Math.min(1, Math.max(0, (seconds - i * 0.018) / 0.7));
        const rise = 1 - (1 - grown) ** 3;
        const sway = FLAGGED.includes(i)
          ? 1
          : 0.8 + 0.2 * Math.sin(seconds * (4 + ((i * 7) % 5) * 0.7) + i * 1.9);
        const height = Math.max(22, tall * rise * sway);
        if (grown) pen.roundRect(i * 40, 560 - height, 22, height, 11);
      });
      pen.fill();
    };
    const live = () => seen && ad.hasAttribute("data-on") && !stage?.hasAttribute("data-away");
    const play = (now: number) => {
      frame = 0;
      if (!live()) return;
      began ||= now;
      draw((now - began) / 1000);
      frame = requestAnimationFrame(play);
    };
    const wake = () => {
      if (!ad.hasAttribute("data-on")) began = 0;
      if (live() && !frame) frame = requestAnimationFrame(play);
    };
    const fit = new ResizeObserver(() => {
      el.width = Math.round(el.clientWidth * Math.min(2, devicePixelRatio));
      el.height = Math.round((el.width * 560) / 1100);
      if (still) draw(9);
    });
    fit.observe(el);
    if (still) return () => fit.disconnect();
    const turns = new MutationObserver(wake);
    for (const one of [ad, stage]) if (one) turns.observe(one, { attributes: true });
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    view.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
      turns.disconnect();
      view.disconnect();
    };
  }, []);
  return <canvas ref={canvas} className="sound" />;
}

"use client";

import { useEffect, useRef } from "react";
import { followPointer } from "./drift";

/** Lets the advert it sits in follow the pointer. */
export default function HeroDrift() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const ad = mark.current?.closest<HTMLElement>(".ad");
    if (!ad || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return followPointer(ad);
  }, []);
  return <span ref={mark} hidden />;
}

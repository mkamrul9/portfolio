"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type CursorPosition = {
    x: number;
    y: number;
};

export default function CustomCursor() {
    const [isVisible, setIsVisible] = useState(false);
    const [isInteractive, setIsInteractive] = useState(false);
    const [position, setPosition] = useState<CursorPosition>({ x: 0, y: 0 });

    useEffect(() => {
        const isFinePointer =
            window.matchMedia("(hover: hover)").matches &&
            window.matchMedia("(pointer: fine)").matches;

        if (!isFinePointer) {
            return;
        }

        const updateCursor = (event: MouseEvent) => {
            setPosition({ x: event.clientX, y: event.clientY });
            setIsVisible(true);

            const target = event.target as HTMLElement | null;
            const interactive =
                !!target?.closest("a, button, input, textarea, select, [role='button'], [data-interactive='true']");
            setIsInteractive(interactive);
        };

        const hideCursor = () => setIsVisible(false);

        window.addEventListener("mousemove", updateCursor);
        window.addEventListener("mouseleave", hideCursor);

        return () => {
            window.removeEventListener("mousemove", updateCursor);
            window.removeEventListener("mouseleave", hideCursor);
        };
    }, []);

    return (
        <motion.div
            aria-hidden="true"
            animate={{
                x: position.x,
                y: position.y,
                opacity: isVisible ? 1 : 0,
                width: isInteractive ? 28 : 12,
                height: isInteractive ? 28 : 20,
                backgroundColor: isInteractive
                    ? "rgba(0, 255, 65, 1)"
                    : "rgba(0, 255, 65, 1)",
            }}
            transition={{ type: "tween", duration: 0 }}
            className="pointer-events-none fixed top-0 left-0 z-[120] rounded-none mix-blend-difference"
            style={{ pointerEvents: "none" }}
        />
    );
}

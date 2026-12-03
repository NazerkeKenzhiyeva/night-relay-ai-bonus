import React, { useEffect, useRef } from "react";

export default function Spectrum({ strength, locked }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext("2d");
    if (!context) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame;

    function draw(time = 0) {
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) {
        if (!reducedMotion) frame = requestAnimationFrame(draw);
        return;
      }
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (element.width !== Math.round(width * ratio) || element.height !== Math.round(height * ratio)) {
        element.width = Math.round(width * ratio);
        element.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const count = Math.floor(width / 7);
      const balance = strength / 100;
      const beat = time / 300;
      for (let index = 0; index < count; index++) {
        const x = (index + 0.5) / count;
        const wave = (Math.sin(index * 1.45 + beat) + 1) / 2;
        const envelope = Math.exp(-((x - .5) ** 2) / .039);
        const magnitude = .06 + wave * .11 + envelope * balance * (.3 + wave * .48);
        const barHeight = magnitude * height;
        context.fillStyle = locked ? `rgba(227,255,118,${.43 + envelope * .53})` : `rgba(163,231,148,${.18 + magnitude * .8})`;
        context.fillRect(x * width - 1, (height - barHeight) / 2, 2.2, barHeight);
      }
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    }

    if (reducedMotion) {
      const observer = new ResizeObserver(() => draw());
      observer.observe(element);
      draw();
      return () => observer.disconnect();
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [strength, locked]);

  return <canvas className="spectrum" ref={canvas} aria-hidden="true" />;
}

import { useEffect, useRef } from "react";

// Dessine l'onde sonore à partir du micro (AnalyserNode). Au repos : barres plates.
export default function Waveform({ analyserRef, active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let raf;
    const BARS = 72;
    const smooth = new Array(BARS).fill(0);
    let data = null;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      canvas.width = r.width * d;
      canvas.height = r.height * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const analyser = analyserRef.current;
      const live = analyser && active;
      if (live) {
        if (!data || data.length !== analyser.frequencyBinCount)
          data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
      }
      const gap = 3;
      const bw = Math.max(2, (w - gap * (BARS - 1)) / BARS);
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "#7dd3fc");
      g.addColorStop(0.5, "#0ea5c6");
      g.addColorStop(1, "#38bdf8");
      ctx.fillStyle = g;
      for (let i = 0; i < BARS; i++) {
        let target = 0.03;
        if (live) {
          const idx = Math.floor((i / BARS) * data.length * 0.6);
          target = Math.max(0.03, Math.min(1, (data[idx] / 255) * 1.7));
        }
        smooth[i] += (target - smooth[i]) * 0.35;
        const envelope = Math.sin((Math.PI * (i + 0.5)) / BARS) * 0.6 + 0.4;
        const bh = Math.max(3, smooth[i] * h * envelope);
        ctx.beginPath();
        ctx.roundRect(i * (bw + gap), (h - bh) / 2, bw, bh, bw / 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [analyserRef, active]);

  return <canvas ref={canvasRef} className="waveform" aria-hidden="true" />;
}

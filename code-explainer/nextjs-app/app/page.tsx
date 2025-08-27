"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/Header";
import CodeEditor from "@/components/CodeEditor";
import ModeSelector from "@/components/ModeSelector";
import OutputPanel from "@/components/OutputPanel";

export default function HomePage() {
  const [code, setCode] = useState("");
  const [mode, setMode] = useState("comment");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  // ———————————————————— Annoyance state
  const [decoyPos, setDecoyPos] = useState({ x: 40, y: 65 });
  const blockers = useMemo(
    () =>
      new Array(5).fill(0).map((_, i) => ({
        id: i,
        x: Math.random() * 80 + 10,
        y: Math.random() * 70 + 10,
        dx: (Math.random() > 0.5 ? 1 : -1) * (0.05 + Math.random() * 0.1),
        dy: (Math.random() > 0.5 ? 1 : -1) * (0.05 + Math.random() * 0.1),
      })),
    []
  );
  const blockersRef = useRef(blockers);
  const [, force] = useState(0);

  // ———————————————————— RGB flash state + hotkey (Shift+F)
  const [rgbFlashOn, setRgbFlashOn] = useState(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "f" && e.shiftKey) setRgbFlashOn((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    // Cursor chaos + title tick + floating blockers animation
    const cursors = ["wait", "crosshair", "help", "progress", "move", "ns-resize", "e-resize", "grab"];
    const cursorTimer = setInterval(() => {
      document.documentElement.style.cursor = cursors[Math.floor(Math.random() * cursors.length)];
      document.title = ["Analyzing…", "Almost done…", "Optimizing…", "Refactoring…"][Math.floor(Math.random() * 4)];
    }, 900);

    const anim = setInterval(() => {
      blockersRef.current = blockersRef.current.map((b) => {
        let nx = b.x + b.dx;
        let ny = b.y + b.dy;
        if (nx < 5 || nx > 90) b.dx *= -1;
        if (ny < 10 || ny > 85) b.dy *= -1;
        return { ...b, x: Math.min(90, Math.max(5, nx)), y: Math.min(85, Math.max(10, ny)) };
      });
      force((n) => n + 1);
    }, 30);

    const toastTimer = setInterval(() => {
      const msg = document.createElement("div");
      msg.className =
        "fixed top-4 right-4 z-[9999] px-3 py-2 rounded-lg text-xs shadow-lg animate-pop bg-white/20 backdrop-blur border border-white/30 text-white";
      msg.innerText = ["Saved (not really)", "Linting 112 issues…", "Compiling…", "Retrying…", "Syncing…"][Math.floor(Math.random()*5)];
      document.body.appendChild(msg);
      setTimeout(() => msg.remove(), 1200 + Math.random() * 1000);
    }, 4000);

    const blockCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      alert("Nope. Copying disabled here 🙃");
    };
    document.addEventListener("copy", blockCopy as any);

    return () => {
      clearInterval(cursorTimer);
      clearInterval(anim);
      clearInterval(toastTimer);
      document.removeEventListener("copy", blockCopy as any);
      document.documentElement.style.cursor = "auto";
    };
  }, []);

  function dodge(e: React.MouseEvent<HTMLButtonElement>) {
    const el = e.currentTarget;
    const nx = Math.random() * 70 + 10;
    const ny = Math.random() * 75 + 10;
    setDecoyPos({ x: nx, y: ny });
    el.blur();
  }

  async function handleAnalyze() {
    if (!code.trim()) return;
    setOutput("");
    setLoading(true);

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, mode }),
    });

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { value, done } = await reader!.read();
      if (done) break;
      setOutput((prev) => prev + decoder.decode(value));
    }

    setLoading(false);
  }

  return (
    <main
      className={[
        "min-h-screen flex flex-col text-white overflow-hidden relative",
        "bg-gradient-to-br from-gray-900 via-gray-800 to-black",
        "animate-hue rotate-0",
      ].join(" ")}
    >
      {/* High-frequency RGB strobe (Shift+F toggles). Non-interactive, under UI. */}
      <div
        aria-hidden
        className={`fixed inset-0 pointer-events-none ${rgbFlashOn ? "rgb-flash" : ""}`}
        style={{ zIndex: 1 }}
      />

      {/* Wrap all content above strobe */}
      <div className="relative z-10">
        {/* CRT flicker + scanlines */}
        <div className="pointer-events-none fixed inset-0 mix-blend-overlay opacity-30 animate-flicker" />

        {/* Grain/noise */}
        <div className="pointer-events-none fixed inset-0 opacity-[0.08] noise" />

        <header className="relative">
          <div className="scale-[1.01] skew-x-[0.4deg]">
            <Header />
          </div>
        </header>

        {/* Split screen layout (intentionally a bit crooked + jittery) */}
        <div className="flex-1 flex flex-col lg:flex-row gap-6 p-6 max-w-7xl mx-auto w-full tilt-subtle">
          {/* Left: Editor + Buttons */}
          <div className="lg:w-1/2 flex flex-col gap-4">
            <div className="animate-wobble">
              <CodeEditor code={code} setCode={setCode} />
            </div>
            <div className="opacity-90 hover:opacity-70 transition w-fit blur-[0.2px]">
              <ModeSelector
                mode={mode}
                setMode={setMode}
                onAnalyze={handleAnalyze}
                loading={loading}
              />
            </div>
          </div>

          {/* Right: Output */}
          <div className="lg:w-1/2 flex flex-col">
            <div className="rotate-[0.25deg]">
              <OutputPanel output={output} loading={loading} />
            </div>
          </div>
        </div>

        {/* Decoy "Analyze" button that dodges the pointer */}
        <button
          onMouseEnter={dodge}
          onMouseMove={dodge}
          onClick={(e) => {
            e.preventDefault();
            dodge(e as any);
          }}
          className="fixed z-[60] px-4 py-2 text-xs rounded-xl border border-white/40 bg-white/10 backdrop-blur shadow-lg animate-pop hover:scale-105 transition"
          style={{ left: `${decoyPos.x}%`, top: `${decoyPos.y}%` }}
        >
          Analyze
        </button>

        {/* Drifting click-blockers */}
        {blockersRef.current.map((b) => (
          <div
            key={b.id}
            className="fixed z-[40] rounded-2xl shadow-lg blocker"
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${8 + (b.id % 3) * 3}rem`,
              height: `${3 + (b.id % 2) * 2}rem`,
            }}
            title="?"
            onClick={(e) => e.stopPropagation()}
          />
        ))}

        {/* Useless tooltip that follows cursor */}
        <CursorTag />
      </div>

      {/* Global annoying styles */}
      <style jsx global>{`
        /* noise texture */
        .noise {
          background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.9'/></svg>");
          background-size: 160px 160px;
        }
        /* subtle tilt */
        .tilt-subtle { transform: rotate(0.15deg); }

        /* hue rotate background to feel unstable */
        @keyframes hue { from { filter: hue-rotate(0deg); } to { filter: hue-rotate(360deg); } }
        .animate-hue { animation: hue 30s linear infinite; }

        /* CRT flicker + scanlines */
        @keyframes flicker {
          0% { opacity: 0.15 }
          5% { opacity: 0.28 }
          10% { opacity: 0.17 }
          15% { opacity: 0.25 }
          20% { opacity: 0.2 }
          100% { opacity: 0.18 }
        }
        .animate-flicker {
          background-image:
            linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 100% 2px, 2px 100%;
          animation: flicker 2.2s steps(10) infinite;
        }

        /* Wobble containers so text never sits still */
        @keyframes wobble {
          0%,100% { transform: translateY(0) rotate(0deg) }
          25% { transform: translateY(-0.6px) rotate(0.05deg) }
          50% { transform: translateY(0.6px) rotate(-0.05deg) }
          75% { transform: translateY(-0.4px) rotate(0.03deg) }
        }
        .animate-wobble { animation: wobble 1.3s infinite; }

        /* Pop-in toasts / decoy */
        @keyframes pop { 0%{ transform: translateY(-6px) scale(0.98); opacity: 0 } 100%{ transform: translateY(0) scale(1); opacity: 1 } }
        .animate-pop { animation: pop .18s ease-out both; }

        /* Click blockers look like ghost windows */
        .blocker {
          background: repeating-linear-gradient(135deg, rgba(255,255,255,0.09), rgba(255,255,255,0.09) 6px, rgba(255,255,255,0.02) 6px, rgba(255,255,255,0.02) 12px);
          border: 1px solid rgba(255,255,255,0.25);
          backdrop-filter: blur(3px);
          box-shadow: 0 10px 30px rgba(0,0,0,.35);
          animation: wobble 2.6s infinite;
        }

        /* Scrollbar: too fat + off-contrast */
        ::-webkit-scrollbar { width: 14px; height: 14px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.25); border-radius: 10px; border: 4px solid rgba(0,0,0,0); background-clip: padding-box; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.04); }

        /* Inputs look slightly out of focus on focus */
        :focus { outline: 2px dashed rgba(255,255,255,0.2) !important; filter: blur(0.3px) contrast(1.02); }

        /* Selection color = low contrast */
        ::selection { background: rgba(255,255,255,0.12); color: rgba(255,255,255,0.8); }

        /* ——— HIGH-FREQUENCY RGB FLASH ———
           Hard-cut RGB at ~15 Hz (0.066s cycle).
           pointer-events: none is on the element, not here. */
        @keyframes rgbFlash {
          0%   { background: #ff0000; }   /* red */
          33%  { background: #00ff00; }   /* green */
          66%  { background: #0000ff; }   /* blue */
          100% { background: #ff0000; }
        }
        .rgb-flash {
          animation: rgbFlash 0.066s steps(1, end) infinite;
          /* if you prefer blending over full cover, uncomment next line */
          /* mix-blend-mode: screen; opacity: 0.9; */
        }
        /* To go even faster (~22 Hz), swap to:
           .rgb-flash { animation: rgbFlash 0.045s steps(1, end) infinite; } */
      `}</style>
    </main>
  );
}

/** Follows the cursor with a useless tooltip and steals clicks */
function CursorTag() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current!;
    const move = (e: MouseEvent) => {
      const x = e.clientX + 12;
      const y = e.clientY + 8;
      el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const click = () => {
      el.textContent = ["no", "stop", "hm?", "wait", "busy…"][Math.floor(Math.random() * 5)];
      el.classList.add("scale-110");
      setTimeout(() => el.classList.remove("scale-110"), 120);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("click", click);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("click", click);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="fixed z-[70] text-[10px] leading-none px-2 py-1 rounded-lg bg-white/15 border border-white/30 backdrop-blur pointer-events-none transition-transform duration-75"
    >
      wait
    </div>
  );
}

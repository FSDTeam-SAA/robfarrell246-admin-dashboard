/* eslint-disable @next/next/no-img-element -- renders come from Cloudinary or as data: URLs */
"use client";

import { useCallback, useRef, useState } from "react";
import { Columns2, Download, Eye, Maximize2, SlidersHorizontal, SquareSplitHorizontal } from "lucide-react";

export type ViewerMode = "Slider" | "Side-by-Side" | "Fade" | "AI Only";

const modes: Array<{ mode: ViewerMode; icon: React.ReactNode }> = [
  { mode: "Slider", icon: <SquareSplitHorizontal /> },
  { mode: "Side-by-Side", icon: <Columns2 /> },
  { mode: "Fade", icon: <SlidersHorizontal /> },
  { mode: "AI Only", icon: <Eye /> },
];

type RenderingViewerProps = {
  title: string;
  subtitle: string | null;
  conceptName: string;
  renderUrl: string;
  sourceUrl: string | null;
  footerTag: string | null;
  onDownload: () => void;
  onFullScreen?: () => void;
  large?: boolean;
};

export default function RenderingViewer({ title, subtitle, conceptName, renderUrl, sourceUrl, footerTag, onDownload, onFullScreen, large = false }: RenderingViewerProps) {
  const [mode, setMode] = useState<ViewerMode>(sourceUrl ? "Slider" : "AI Only");
  const [split, setSplit] = useState(50);
  const [fade, setFade] = useState(50);
  const activeMode = sourceUrl ? mode : "AI Only";

  return (
    <section className="overflow-hidden rounded-[5px] border border-[#CBD7E6] bg-white">
      <header className="flex flex-col gap-3 border-b border-[#DCE5EF] p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h3 className="truncate text-[12px] font-semibold text-[#151D30]">{title}</h3>
          {subtitle && <p className="mt-0.5 truncate text-[9px] text-[#65758C]">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {modes.map((item) => {
            const disabled = !sourceUrl && item.mode !== "AI Only";
            return (
              <button
                type="button"
                key={item.mode}
                disabled={disabled}
                title={disabled ? "No original space photo was sent with this rendering" : undefined}
                onClick={() => setMode(item.mode)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-[3px] px-2.5 text-[10px] transition disabled:cursor-not-allowed disabled:opacity-40 [&>svg]:h-3 [&>svg]:w-3 ${activeMode === item.mode ? "bg-[#2861E7] text-white" : "text-[#46566E] hover:bg-[#F1F5FA]"}`}
              >
                {item.icon}
                {item.mode}
              </button>
            );
          })}
          <IconButton label="Download rendering" onClick={onDownload}><Download /></IconButton>
          {onFullScreen && <IconButton label="Full screen" onClick={onFullScreen}><Maximize2 /></IconButton>}
        </div>
      </header>

      <div className="p-3">
        <div className={`relative w-full overflow-hidden rounded-[3px] bg-[#E7EDF5] ${large ? "aspect-[16/9] max-h-[78vh]" : "aspect-[16/7]"}`}>
          {activeMode === "Slider" && sourceUrl && <SliderCompare sourceUrl={sourceUrl} renderUrl={renderUrl} split={split} onSplit={setSplit} conceptName={conceptName} />}
          {activeMode === "Side-by-Side" && sourceUrl && (
            <div className="grid h-full grid-cols-2 gap-1">
              <div className="relative h-full"><Img src={sourceUrl} alt="Current raw vacancy" /><Chip>Current Raw Vacancy</Chip></div>
              <div className="relative h-full"><Img src={renderUrl} alt={`AI rendering of ${conceptName}`} /><Chip primary>AI Transformed</Chip></div>
            </div>
          )}
          {activeMode === "Fade" && sourceUrl && (
            <>
              <Img src={sourceUrl} alt="Current raw vacancy" />
              <img src={renderUrl} alt={`AI rendering of ${conceptName}`} style={{ opacity: fade / 100 }} className="absolute inset-0 h-full w-full object-cover" />
              <Chip>Current Raw Vacancy</Chip>
              <Chip primary right>AI Transformed: {conceptName}</Chip>
              <label className="absolute bottom-3 left-1/2 flex w-[min(320px,80%)] -translate-x-1/2 items-center gap-2 rounded-full bg-white/95 px-4 py-1.5 text-[10px] text-[#27364B] shadow">
                Original
                <input type="range" min={0} max={100} value={fade} onChange={(event) => setFade(Number(event.target.value))} className="flex-1 accent-[#2861E7]" aria-label="Fade between original and AI rendering" />
                Concept
              </label>
            </>
          )}
          {activeMode === "AI Only" && (
            <>
              <Img src={renderUrl} alt={`AI rendering of ${conceptName}`} />
              <Chip primary right>AI Transformed: {conceptName}</Chip>
            </>
          )}
        </div>
        <footer className="mt-2.5 flex flex-col gap-2 text-[10px] text-[#65758C] sm:flex-row sm:items-center sm:justify-between">
          <p><span className="font-semibold text-[#27364B]">Conceptual Architectural AI Visualization.</span> For spatial feasibility, lease marketing &amp; cost planning.</p>
          {footerTag && <span className="w-fit rounded-[3px] bg-[#F1F5FA] px-2 py-1 text-[#46566E]">{footerTag}</span>}
        </footer>
      </div>
    </section>
  );
}

function SliderCompare({ sourceUrl, renderUrl, split, onSplit, conceptName }: { sourceUrl: string; renderUrl: string; split: number; onSplit: (value: number) => void; conceptName: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX: number) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    onSplit(Math.min(100, Math.max(0, Math.round(((clientX - rect.left) / rect.width) * 100))));
  }, [onSplit]);

  return (
    <div
      ref={frame}
      className="absolute inset-0 cursor-ew-resize select-none touch-none"
      onPointerDown={(event) => { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); moveTo(event.clientX); }}
      onPointerMove={(event) => { if (dragging.current) moveTo(event.clientX); }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}
    >
      <Img src={sourceUrl} alt="Current raw vacancy" />
      <img src={renderUrl} alt={`AI rendering of ${conceptName}`} draggable={false} style={{ clipPath: `inset(0 0 0 ${split}%)` }} className="absolute inset-0 h-full w-full object-cover" />
      {split > 12 && <Chip>Current Raw Vacancy</Chip>}
      {split < 70 && <Chip primary right>AI Transformed: {conceptName} ({100 - split}%)</Chip>}
      <div className="absolute inset-y-0 w-0.5 bg-[#2861E7]" style={{ left: `${split}%` }}>
        <button
          type="button"
          role="slider"
          aria-label="Compare original and AI rendering"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={split}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") onSplit(Math.max(0, split - 5));
            if (event.key === "ArrowRight") onSplit(Math.min(100, split + 5));
          }}
          className="absolute left-1/2 top-1/2 flex h-7 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[3px] border border-[#2861E7] bg-white text-[#2861E7] shadow focus:outline-none focus:ring-2 focus:ring-[#2861E7]/40"
        >
          <SquareSplitHorizontal className="h-3 w-3" />
        </button>
      </div>
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-4 py-1.5 text-[10px] font-medium text-[#27364B] shadow">
        {100 - split}% Concept / {split}% Original
      </span>
    </div>
  );
}

function Img({ src, alt }: { src: string; alt: string }) {
  return <img src={src} alt={alt} draggable={false} className="absolute inset-0 h-full w-full object-cover" />;
}

function Chip({ children, primary = false, right = false }: { children: React.ReactNode; primary?: boolean; right?: boolean }) {
  return (
    <span className={`absolute top-3 max-w-[60%] truncate rounded-full px-3 py-1.5 text-[9px] font-medium uppercase tracking-wide text-white sm:text-[10px] ${right ? "right-3" : "left-3"} ${primary ? "bg-[#2861E7]" : "bg-[#151D30]"}`}>
      {children}
    </span>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] bg-[#F1F5FA] text-[#46566E] hover:text-[#2861E7] [&>svg]:h-3.5 [&>svg]:w-3.5">
      {children}
    </button>
  );
}

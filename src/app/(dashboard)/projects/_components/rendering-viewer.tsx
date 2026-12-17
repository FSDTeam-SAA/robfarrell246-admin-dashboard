/* eslint-disable @next/next/no-img-element -- renders come from Cloudinary or as data: URLs */
"use client";

import { useCallback, useRef, useState } from "react";
import { Columns2, Eye, FileDown, Minimize2, RefreshCw, SlidersHorizontal, Sparkles, SquareSplitHorizontal } from "lucide-react";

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
    <section className="overflow-hidden rounded-[3px] border border-[#CBD5E1] bg-white">
      <header className="flex flex-col gap-3 border-b border-[#CBD5E1] p-4 sm:px-5 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <RoundIcon><Sparkles /></RoundIcon>
          <div className="min-w-0">
          <h3 title={title} className="truncate text-base font-semibold text-[#0F172A]">{title}</h3>
          {subtitle && <p className="mt-1 truncate text-xs text-[#475569]">{subtitle}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {modes.map((item) => {
            const disabled = !sourceUrl && item.mode !== "AI Only";
            return (
              <button
                type="button"
                key={item.mode}
                disabled={disabled}
                title={disabled ? "No original space photo was sent with this rendering" : undefined}
                onClick={() => setMode(item.mode)}
                className={`inline-flex h-9 items-center gap-2 rounded-[4px] px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 2xl:px-4 2xl:text-base [&>svg]:h-5 [&>svg]:w-5 [&>svg]:stroke-[1.5] ${activeMode === item.mode ? "bg-[#2563EB] text-white" : "text-[#475569] hover:bg-[#F1F5F9]"}`}
              >
                {item.icon}
                {item.mode}
              </button>
            );
          })}
          {/* Only the project owner (landlord/tenant) may run POST /ai/visualize */}
          {!large && <button type="button" disabled title="Only the project owner can regenerate renderings" className="inline-flex h-12 cursor-not-allowed items-center gap-2 rounded-[2px] bg-[#EFF6FF] px-4 text-sm font-medium text-[#2563EB] 2xl:text-base"><RefreshCw className="h-5 w-5" strokeWidth={1.5} />Regenerate</button>}
          <IconButton label="Download rendering" onClick={onDownload}><FileDown /></IconButton>
          {onFullScreen && <IconButton label="Full screen" onClick={onFullScreen}><Minimize2 /></IconButton>}
        </div>
      </header>

      <div className="p-4 sm:p-5">
        <div className={`relative w-full overflow-hidden bg-[#E2E8F0] ${large ? "aspect-[16/9] max-h-[72vh]" : "aspect-[4/3] sm:aspect-[8/3]"}`}>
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
              <label className="absolute bottom-3 left-1/2 flex w-[min(320px,80%)] -translate-x-1/2 items-center gap-2 rounded-full border border-[#CBD5E1] bg-[#E2E8F0] px-5 py-3 text-sm font-medium text-[#0F172A]">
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
        <footer className="mt-3 flex flex-col gap-2 text-base text-[#475569] sm:flex-row sm:items-center sm:justify-between">
          <p><Sparkles className="mr-1 inline h-4 w-4 text-[#F59E0B]" strokeWidth={1.5} /><span className="font-semibold">Conceptual Architectural AI Visualization.</span> For spatial feasibility, lease marketing &amp; cost planning.</p>
          {footerTag && <span className="w-fit shrink-0 rounded-[6px] bg-[#F1F5F9] px-3 py-2">{footerTag}</span>}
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
      <div className="absolute inset-y-0 w-1 -translate-x-1/2 bg-[#2563EB]" style={{ left: `${split}%` }}>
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
          className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[4px] border-2 border-[#2563EB] bg-white text-[#2563EB] shadow focus:outline-none focus:ring-2 focus:ring-[#2861E7]/40"
        >
          <SquareSplitHorizontal className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white bg-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#0F172A] sm:bottom-5 sm:px-8 sm:py-3.5 sm:text-base">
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
    <span className={`absolute top-3 max-w-[48%] truncate rounded-full border border-white px-3 py-2 text-xs font-medium uppercase text-white sm:top-5 sm:px-8 sm:py-3.5 sm:text-base ${right ? "right-3 sm:right-4" : "left-3 sm:left-4"} ${primary ? "bg-[#2563EB]" : "bg-[#0F172A]"}`}>
      {children}
    </span>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="inline-flex h-12 w-12 items-center justify-center rounded-[2px] bg-[#F1F5F9] text-[#0F172A] transition hover:text-[#2563EB] [&>svg]:h-5 [&>svg]:w-5 [&>svg]:stroke-[1.5]">
      {children}
    </button>
  );
}

export function RoundIcon({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0FDF4] text-[#16A34A] [&>svg]:h-5 [&>svg]:w-5 [&>svg]:stroke-[1.5]">{children}</span>;
}

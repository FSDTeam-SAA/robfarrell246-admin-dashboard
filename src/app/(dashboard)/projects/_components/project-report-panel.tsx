"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, ChevronDown, FileDown, Share2, ShieldCheck, ZoomIn, ZoomOut } from "lucide-react";
import { ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { buildReportPages, REPORT_WIDTH, type ReportData } from "./project-report-pages";
import { printReport, ReportWatermark, shareBrief, useReportData } from "./project-report-print";
import type { DashboardProject } from "./projects-api";

const ZOOMS = [50, 75, 100, 125, 150, 200, 300];

function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / REPORT_WIDTH) || 1));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, scale };
}

export default function ProjectReportPanel({ project, activeConceptId }: { project: DashboardProject; activeConceptId: string | null }) {
  const { data, isPending, failed } = useReportData(project, activeConceptId);
  if (failed) return <div className="mx-3 mt-6 sm:mx-4 lg:mx-6"><ApiErrorState message={failed.error?.message ?? "Request failed"} onRetry={() => failed.refetch()} /></div>;
  if (isPending) return <div className="mx-3 mt-6 sm:mx-4 lg:mx-6"><ApiLoadingSkeleton rows={8} /></div>;

  return <ReportViewer data={data} />;
}

function ReportViewer({ data }: { data: ReportData }) {
  const [mode, setMode] = useState<"folio" | "page">("folio");
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [branded, setBranded] = useState(true);
  const [watermark, setWatermark] = useState(true);
  const { ref: frame, scale } = useFitScale();
  const pagesRef = useRef<HTMLDivElement>(null);
  const pages = buildReportPages(data, branded);
  const total = pages.length;

  // In the continuous folio the page number follows the scroll position
  useEffect(() => {
    const root = pagesRef.current;
    if (mode !== "folio" || !root) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.reportPage));
    }, { rootMargin: "-25% 0px -70% 0px" });
    root.querySelectorAll("[data-report-page]").forEach((page) => observer.observe(page));
    return () => observer.disconnect();
  }, [mode, total]);

  const goTo = (index: number) => {
    const next = Math.min(total - 1, Math.max(0, index));
    setCurrent(next);
    if (mode === "folio") pagesRef.current?.querySelector(`[data-report-page="${next}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const exportPdf = () => { if (pagesRef.current) printReport(pagesRef.current, data.project.address); };

  const zoomIndex = ZOOMS.indexOf(zoom);
  const box = "flex h-[50px] items-center rounded-[4px] border border-[#94A3B8] bg-white";
  const toggle = (active: boolean) => `inline-flex h-[50px] items-center gap-3.5 rounded-[4px] border border-[#2563EB] px-2.5 text-base font-medium text-[#2563EB] transition ${active ? "bg-[#EFF6FF]" : "bg-white opacity-60 hover:opacity-100"}`;

  return (
    <div className="mx-3 mt-6 sm:mx-4 lg:mx-6">
      <div className="border-b border-[#CBD5E1] pb-5 pt-4 sm:px-[22px]">
        <div className="flex flex-wrap gap-4">
          <div role="group" aria-label="Report view" className={`${box} gap-1 px-2`}>
            {(["folio", "page"] as const).map((item) => (
              <button type="button" key={item} aria-pressed={mode === item} onClick={() => setMode(item)} className={`h-9 whitespace-nowrap rounded-[4px] px-4 text-base font-medium transition sm:px-7 ${mode === item ? "bg-[#2563EB] text-white" : "text-[#475569] hover:text-[#2563EB]"}`}>{item === "folio" ? "Continuous Folio" : `Page View (${current + 1}/${total})`}</button>
            ))}
          </div>
          <label className={`${box} relative max-w-full`}>
            <select aria-label="Go to page" value={current} onChange={(event) => goTo(Number(event.target.value))} className="h-full w-[290px] max-w-full cursor-pointer appearance-none truncate rounded-[4px] bg-transparent pl-2.5 pr-9 text-base font-medium text-[#475569] outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]">
              {pages.map((page, index) => <option key={page.title} value={index}>Page {index + 1}: {page.title}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#475569]" />
          </label>
          <div className={`${box} gap-2 px-2 text-sm font-medium text-[#0F172A]`}>
            <button type="button" disabled={current === 0} onClick={() => goTo(current - 1)} className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#E2E8F0] px-2.5 hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50"><ArrowLeft className="h-3.5 w-3.5" />Prev</button>
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[4px] bg-[#2563EB] px-2 text-white">{current + 1}</span>OF
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[4px] border border-[#E2E8F0] bg-[#F1F5F9] px-2">{total}</span>
            <button type="button" disabled={current === total - 1} onClick={() => goTo(current + 1)} className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#E2E8F0] px-2.5 hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50">Next<ArrowRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-4">
          <div className={`${box} gap-1 px-1 text-base text-[#475569]`}>
            <button type="button" aria-label="Zoom in" disabled={zoomIndex === ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[zoomIndex + 1])} className="inline-flex h-9 w-8 items-center justify-center rounded-[4px] hover:bg-[#F1F5F9] disabled:opacity-40"><ZoomIn className="h-[18px] w-[18px]" strokeWidth={1.5} /></button>
            <span className="w-12 text-center">{zoom}%</span>
            <button type="button" aria-label="Zoom out" disabled={zoomIndex === 0} onClick={() => setZoom(ZOOMS[zoomIndex - 1])} className="inline-flex h-9 w-8 items-center justify-center rounded-[4px] hover:bg-[#F1F5F9] disabled:opacity-40"><ZoomOut className="h-[18px] w-[18px]" strokeWidth={1.5} /></button>
          </div>
          <button type="button" aria-pressed={branded} onClick={() => setBranded((value) => !value)} className={toggle(branded)}><Building2 className="h-6 w-6" strokeWidth={1.5} />VisionBeforeLease Brand</button>
          <button type="button" aria-pressed={watermark} onClick={() => setWatermark((value) => !value)} className={toggle(watermark)}><ShieldCheck className="h-6 w-6" strokeWidth={1.5} />Confidential Watermark</button>
          <button type="button" onClick={exportPdf} className="inline-flex h-[52px] items-center gap-2.5 rounded-[2px] bg-[#2563EB] px-8 text-base font-medium text-white transition hover:bg-[#1D4ED8]"><FileDown className="h-5 w-5" strokeWidth={1.5} />Export PDF</button>
          <button type="button" onClick={() => shareBrief(data)} title="Copy a text summary of this report" className="inline-flex h-[52px] items-center gap-2.5 rounded-[2px] bg-[#F1F5F9] px-8 text-base font-medium text-[#0F172A] transition hover:bg-[#E2E8F0]"><Share2 className="h-5 w-5" strokeWidth={1.5} />Share</button>
        </div>
      </div>

      <div ref={frame} className="mt-6 overflow-x-auto">
        {/* Pages keep the fixed design width and are scaled to the space available */}
        <div ref={pagesRef} className="relative overflow-hidden" style={{ width: REPORT_WIDTH, zoom: (scale * zoom) / 100 }}>
          {pages.map((page, index) => {
            const hidden = mode === "page" && index !== current;
            return (
              <div key={page.title} data-report-page={index} aria-hidden={hidden || undefined} className={hidden ? "invisible absolute left-0 top-0 w-full" : `relative scroll-mt-24 ${mode === "folio" && index < total - 1 ? "mb-12" : ""}`}>
                {page.content}
                {watermark && <ReportWatermark />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { projectSqft } from "./project-overview-insights";
import { buildReportPages, REPORT_WIDTH, type ReportData } from "./project-report-pages";
import { conceptName, copyText, costRange, pickActiveConcept } from "./rendering-utils";
import { useAnalysisMarket, useAnalysisRenderings, useAnalysisReport, useAnalysisVersions, type DashboardProject } from "./projects-api";

const PRINT_ID = "report-print-root";
/** A3 portrait with 8mm margins is 1062 CSS px wide */
const PRINT_CSS = `
#${PRINT_ID} { display: none; }
@media print {
  @page { size: A3 portrait; margin: 8mm; }
  html, body { background: #fff !important; }
  body > *:not(#${PRINT_ID}) { display: none !important; }
  #${PRINT_ID} { display: block; width: ${REPORT_WIDTH}px; zoom: ${1062 / REPORT_WIDTH}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #${PRINT_ID} > [data-report-page] { break-after: page; margin: 0; }
  #${PRINT_ID} > [data-report-page]:last-child { break-after: auto; }
  #${PRINT_ID} tr, #${PRINT_ID} article { break-inside: avoid; }
}`;
/** Lets the report map measure itself and request its tiles before the pages are copied */
const LAYOUT_DELAY_MS = 400;
const IMAGE_TIMEOUT_MS = 8000;

/** Everything the report shows for the active concept */
export function useReportData(project: DashboardProject, activeConceptId: string | null) {
  const renderings = useAnalysisRenderings(project.id);
  const market = useAnalysisMarket(project.id);
  const report = useAnalysisReport(project.id);
  const versions = useAnalysisVersions(project.id);
  const queries = [renderings, market, report, versions];
  const concepts = renderings.data?.concepts ?? [];
  const data: ReportData = {
    project,
    concept: pickActiveConcept(concepts, activeConceptId),
    conceptCount: concepts.length,
    market: market.data ?? null,
    report: report.data ?? null,
    version: versions.data?.find((item) => item.status === "completed" || item.status === "partial")?.version ?? null,
  };
  return { data, isPending: queries.some((query) => query.isPending), failed: queries.find((query) => query.isError) };
}

/** Copies a short text summary of the report */
export function shareBrief({ project, concept, report }: ReportData) {
  const sqft = projectSqft(project);
  const range = concept && costRange(concept.cost);
  return copyText([
    `${project.address}${project.location !== "—" ? ` - ${project.location}` : ""}`,
    sqft != null && `${sqft.toLocaleString("en-US")} RSF`,
    concept && `Recommended concept: ${conceptName(concept)}${concept.fitScore == null ? "" : ` (${concept.fitScore}/100 fit)`}`,
    range && `Estimated net build-out: ${range}`,
    report?.executiveSummary,
  ].filter(Boolean).join("\n"), "Report summary");
}

/** Prints a copy of the pages placed directly under <body>, so the dashboard stays out of the PDF */
export async function printReport(source: HTMLElement, address: string) {
  document.getElementById(PRINT_ID)?.remove();
  const root = document.createElement("div");
  root.id = PRINT_ID;
  // The copy lives outside the project section, so it needs that section's next/font class
  root.className = source.closest<HTMLElement>("[data-project-font]")?.dataset.projectFont ?? "";
  const style = document.createElement("style");
  style.textContent = PRINT_CSS;
  root.appendChild(style);
  source.querySelectorAll("[data-report-page]").forEach((page) => {
    const copy = page.cloneNode(true) as HTMLElement;
    copy.className = "relative";
    copy.removeAttribute("aria-hidden");
    root.appendChild(copy);
  });
  document.body.appendChild(root);
  await imagesLoaded(root);
  if (!root.isConnected) return; // replaced by a newer print

  const title = document.title;
  document.title = `${address} - Feasibility Report`;
  window.addEventListener("afterprint", () => { root.remove(); document.title = title; }, { once: true });
  window.print();
}

/** Resolves once every image has loaded or failed, or after the timeout */
function imagesLoaded(root: HTMLElement) {
  const pending = Array.from(root.querySelectorAll("img")).filter((image) => !image.complete).map((image) => new Promise<void>((resolve) => {
    image.addEventListener("load", () => resolve(), { once: true });
    image.addEventListener("error", () => resolve(), { once: true });
  }));
  return Promise.race([Promise.all(pending), new Promise((resolve) => setTimeout(resolve, IMAGE_TIMEOUT_MS))]);
}

export function ReportWatermark() {
  return <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"><span className="-rotate-[30deg] whitespace-nowrap text-[170px] font-bold tracking-widest text-[#0F172A]/[0.04]">CONFIDENTIAL</span></span>;
}

/** Renders the report off screen, prints it once, then calls onDone (which must be stable) */
export function ReportPrintJob({ data, onDone }: { data: ReportData; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const address = data.project.address;

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        if (ref.current) await printReport(ref.current, address);
      } finally {
        onDone();
      }
    }, LAYOUT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [address, onDone]);

  return (
    <div ref={ref} aria-hidden className="invisible fixed left-[-10000px] top-0" style={{ width: REPORT_WIDTH }}>
      {buildReportPages(data, true).map((page, index) => <div key={page.title} data-report-page={index} className="relative">{page.content}<ReportWatermark /></div>)}
    </div>
  );
}

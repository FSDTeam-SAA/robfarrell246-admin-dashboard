/* eslint-disable @next/next/no-img-element -- renders come from Cloudinary or as data: URLs */
"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, ChevronRight, Copy, FileDown, ImageOff, Layers, Minimize2, Palette, Sparkles, Star, X } from "lucide-react";
import { ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { ProjectApiUnavailable } from "./project-api-unavailable";
import { humanize, landlordTi, projectSqft, sentence, systemCards } from "./project-overview-insights";
import RenderingViewer, { RoundIcon } from "./rendering-viewer";
import { conceptName, copyText, costPerSqft, costRange, downloadImage, formatUsd, pickActiveConcept, titleCase } from "./rendering-utils";
import { useAnalysisRenderings, type ConceptVisualization, type DashboardProject, type RenderingConcept } from "./projects-api";

type Perspective = {
  key: string;
  title: string;
  renderUrl: string;
  sourceUrl: string | null;
  sourceKind: string | null;
  visualization: ConceptVisualization;
};

const perspectivesOf = (concept: RenderingConcept | undefined): Perspective[] =>
  (concept?.visualizations ?? []).flatMap((visualization, runIndex) =>
    visualization.images.map((image, index) => ({
      key: `${visualization.runId}-${index}`,
      title: `${visualization.label || `Rendering ${runIndex + 1}`}${visualization.images.length > 1 ? ` · View ${index + 1}` : ""}`,
      renderUrl: image.url,
      sourceUrl: image.sourceUrl,
      sourceKind: image.sourceKind,
      visualization,
    })),
  );

type Props = {
  project: DashboardProject;
  activeConceptId: string | null;
  onConceptChange: (conceptId: string) => void;
};

export default function ProjectRenderingsPanel({ project, activeConceptId, onConceptChange }: Props) {
  const renderingsQuery = useAnalysisRenderings(project.id);
  const [perspectiveKey, setPerspectiveKey] = useState<string | null>(null);
  const [fullScreen, setFullScreen] = useState(false);

  const concepts = useMemo(() => renderingsQuery.data?.concepts ?? [], [renderingsQuery.data]);
  const activeConcept = pickActiveConcept(concepts, activeConceptId);
  const perspectives = useMemo(() => perspectivesOf(activeConcept), [activeConcept]);
  const perspective = perspectives.find((item) => item.key === perspectiveKey) ?? perspectives[0];
  const sqft = projectSqft(project);
  const size = useImageSize(perspective?.renderUrl);

  useEffect(() => setPerspectiveKey(null), [activeConcept?.conceptId]);

  if (renderingsQuery.isLoading) return <div className="m-3 sm:m-4 lg:m-6"><ApiLoadingSkeleton rows={5} /></div>;
  if (renderingsQuery.isError) return <div className="m-3 sm:m-4 lg:m-6"><ApiErrorState message={renderingsQuery.error.message} onRetry={() => renderingsQuery.refetch()} /></div>;
  if (!activeConcept) return <ProjectApiUnavailable title="Photorealistic AI Tenant Visualizations" message="No AI concepts or renderings have been generated for this project yet. They appear here once the owner runs an AI analysis or concept visualization." />;

  const name = conceptName(activeConcept);
  const range = costRange(activeConcept.cost);
  const perSqft = costPerSqft(activeConcept.cost, sqft);
  const ti = landlordTi(project);
  const contribution = project.leaseTerms.landlord_work_contribution;
  const prompt = perspective?.visualization.description ?? "";
  const download = () => perspective && downloadImage(perspective.renderUrl, `${activeConcept.conceptId}-${perspective.key}.png`);
  const viewer = perspective && {
    title: `${name} • ${perspective.title}`,
    subtitle: perspective.visualization.label,
    conceptName: name,
    renderUrl: perspective.renderUrl,
    sourceUrl: perspective.sourceUrl,
    footerTag: perSqft ? `Est. build-out: ${perSqft}` : null,
    onDownload: download,
  };

  return (
    <div className="mx-3 mt-6 flex flex-col gap-5 sm:mx-4 lg:mx-6">
      <section className="rounded-[3px] border border-[#CBD5E1] bg-white">
        <div className="border-b border-[#CBD5E1] p-5">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-2 rounded-[6px] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#16A34A]"><Sparkles className="h-4 w-4" strokeWidth={1.5} />AI Spatial Intelligence Engine</span>
            <span className="text-sm text-[#475569]">{concepts.length} Architectural Concept Dossier{concepts.length === 1 ? "" : "s"}</span>
          </p>
          <h2 className="mt-3 text-xl font-semibold text-[#0F172A]">Photorealistic AI Tenant Visualizations</h2>
          <p className="mt-2 text-base leading-5 text-[#475569]">Explore how this vacant commercial footprint converts into top recommended business concepts. Select a concept below to inspect its multi-angle transformations against the original space.</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <PanelButton primary disabled={!perspective} onClick={() => setFullScreen(true)} icon={<Sparkles />}>AI Rendering Studio</PanelButton>
            <PanelButton disabled={!perspective} onClick={download} icon={<FileDown />}>{size && size.width >= 3840 ? "Download 4K" : "Download Rendering"}</PanelButton>
          </div>
        </div>

        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          {concepts.map((concept) => {
            const active = concept.conceptId === activeConcept.conceptId;
            const views = perspectivesOf(concept).length;
            const cost = costPerSqft(concept.cost, sqft);
            const tag = active ? "bg-[#F0FDF4] text-[#16A34A]" : "bg-[#F1F5F9] text-[#475569]";
            return (
              <button type="button" key={concept.conceptId} aria-pressed={active} onClick={() => onConceptChange(concept.conceptId)} className={`flex flex-col rounded-[6px] border p-4 text-left transition ${active ? "border-[#2563EB] shadow-[0_0_0_1px_#2563EB]" : "border-[#CBD5E1] hover:border-[#93C5FD]"}`}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span className={`rounded-[6px] px-2 py-0.5 text-xs font-semibold ${tag}`}>Concept #{concept.rank}</span>
                  <span className="text-sm text-[#475569]">Fit Score: <b className={`ml-1 text-xs font-semibold ${active ? "text-[#16A34A]" : "text-[#2563EB]"}`}>{concept.fitScore == null ? "—" : `${concept.fitScore} / 100`}</b></span>
                </span>
                <span className="mt-3.5 text-lg font-semibold leading-6 text-[#0F172A] 2xl:text-xl 2xl:leading-6">{conceptName(concept)}</span>
                <span className="mt-2.5 line-clamp-3 min-h-[60px] text-base leading-5 text-[#475569]">{concept.rationale || "No rationale was returned for this concept."}</span>
                <span className="mt-auto block w-full pt-3">
                  <span className="flex items-center justify-between gap-2 border-t border-[#CBD5E1] pt-3.5">
                    <span className={`rounded-[6px] px-2 py-0.5 text-xs font-semibold ${cost ? tag : "bg-[#F1F5F9] text-[#475569]"}`}>{cost ?? "No cost estimate"}</span>
                    <span className="inline-flex items-center gap-2 text-sm text-[#475569]">{views} Perspective{views === 1 ? "" : "s"}<ChevronRight className="h-4 w-4" /></span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-col gap-6 bg-white p-4">
        {perspective && viewer ? (
          <>
            <header className="flex flex-col gap-4 border-b border-[#CBD5E1] pb-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#16A34A]"><Star className="h-3 w-3 fill-current" />#{activeConcept.rank} Recommended Tenant Match</span>
                  {perspective.sourceKind && <span className="text-sm text-[#475569]">• {titleCase(perspective.sourceKind)}</span>}
                </p>
                <h2 className="mt-3 text-xl font-semibold text-[#0F172A]">{perspective.title}</h2>
                {prompt && <p className="mt-2 line-clamp-2 text-base leading-5 text-[#475569]">{prompt}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap gap-4">
                <PanelButton primary disabled={!prompt} onClick={() => copyText(prompt)} icon={<Copy />}>Copy Prompt</PanelButton>
                <PanelButton onClick={() => setFullScreen(true)} icon={<Minimize2 />}>Full Screen</PanelButton>
              </div>
            </header>

            <RenderingViewer key={perspective.key} {...viewer} onFullScreen={() => setFullScreen(true)} />

            <section className="rounded-[3px] border border-[#CBD5E1]">
              <header className="flex flex-col gap-2 border-b border-[#CBD5E1] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <h3 className="flex items-center gap-2 text-base font-semibold text-[#0F172A]"><RoundIcon><Camera /></RoundIcon>Architectural Angles for {name}</h3>
                <span className="text-xs text-[#475569]">Click any perspective to load in interactive comparison</span>
              </header>
              <div className="grid grid-cols-1 gap-5 p-5 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                {perspectives.map((item) => {
                  const selected = item.key === perspective.key;
                  return (
                    <button type="button" key={item.key} aria-pressed={selected} onClick={() => setPerspectiveKey(item.key)} className={`overflow-hidden rounded-[10px] border bg-[#F8FAFC] text-left transition ${selected ? "border-[#2563EB] shadow-[0_0_0_1px_#2563EB]" : "border-[#CBD5E1] hover:border-[#93C5FD]"}`}>
                      <span className="relative block aspect-[8/5] bg-[#E2E8F0]">
                        <img src={item.renderUrl} alt={item.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                        {item.sourceKind && <span className="absolute right-3 top-3 rounded-[4px] bg-[#0F172A] px-1.5 py-1 text-xs leading-4 text-white">{titleCase(item.sourceKind)}</span>}
                      </span>
                      <span className="block px-3 py-2.5">
                        <span title={item.title} className="block truncate text-lg font-medium leading-6 text-[#0F172A]">{item.title}</span>
                        <span className="block truncate text-sm text-[#475569]">{item.visualization.completedAt ? new Date(item.visualization.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "AI rendering"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <section className="flex min-h-[220px] flex-col items-center justify-center rounded-[3px] border border-[#CBD5E1] p-6 text-center">
            <ImageOff className="h-8 w-8 text-[#475569]" strokeWidth={1.5} />
            <h2 className="mt-3 text-base font-semibold text-[#0F172A]">{name}</h2>
            {activeConcept.rendering?.status === "failed" ? (
              <>
                <p className="mt-1 text-sm text-[#475569]"><b className="font-semibold text-[#DC2626]">Rendering failed.</b> {activeConcept.rendering.reason}</p>
                {activeConcept.rendering.detail && <p className="mt-1 text-xs text-[#64748B]">Technical detail: {activeConcept.rendering.detail}</p>}
              </>
            ) : (
              <p className="mt-1 text-sm text-[#475569]">No AI renderings have been generated for this concept yet.</p>
            )}
          </section>
        )}

        <SpatialConversion project={project} concept={activeConcept} sqft={sqft} />

        <section className="rounded-[3px] border border-[#CBD5E1]">
          <header className="flex items-center gap-2 border-b border-[#CBD5E1] p-4 sm:px-5">
            <RoundIcon><Palette /></RoundIcon>
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">Architectural Materials &amp; Finishes Specification Board</h3>
              <p className="mt-1 text-xs text-[#475569]">Commercial-grade materials used in the AI rendering.</p>
            </div>
          </header>
          {/* The AI service returns no material list yet */}
          <p className="p-5 text-sm text-[#475569]">The AI service does not return material specifications yet.</p>
        </section>

        <section className="rounded-[3px] border border-[#CBD5E1] bg-[#F1F5F9]">
          <header className="flex flex-col gap-2 border-b border-[#CBD5E1] p-4 text-xs text-[#475569] lg:flex-row lg:items-center lg:justify-between">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#0F172A]"><RoundIcon><Sparkles /></RoundIcon>VisionSpatial Neural Diffusion Architecture Parameters</h3>
            <span><b className="font-semibold">Engine config:</b> {perspective?.visualization.configVersion || "—"}</span>
            <span><b className="font-semibold">Res:</b> {size ? `${size.width} x ${size.height}` : "—"}</span>
          </header>
          <div className="p-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-semibold text-[#0F172A]">Synthesized Spatial Prompt:</h4>
              <button type="button" disabled={!prompt} onClick={() => copyText(prompt)} className="inline-flex h-[52px] items-center gap-2.5 rounded-[2px] border border-[#94A3B8] px-8 text-base font-medium text-[#0F172A] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"><Copy className="h-5 w-5" strokeWidth={1.5} />Copy Prompt</button>
            </div>
            <p className="mt-3 rounded-[3px] border border-[#64748B] bg-white p-4 text-sm leading-[17px] text-[#64748B]">{prompt || "The AI did not return an architecture description for this rendering."}</p>
            <footer className="mt-3 flex flex-col gap-2 border-t border-[#CBD5E1] pt-3 text-sm text-[#475569] lg:flex-row lg:justify-between">
              <span>Target Opening Timeline: <b className="font-medium text-[#0F172A]">{project.preferences.opening_timeline ? humanize(project.preferences.opening_timeline) : "—"}</b></span>
              <span>Estimated Tenant Net CapEx: <b className="font-medium text-[#0F172A]">{range ?? "—"}</b></span>
              <span>Landlord TI Contribution: <b className="font-medium text-[#0F172A]">{contribution == null ? "—" : `${formatUsd(contribution)}${sqft && ti ? ` (${ti} TI)` : ""}`}</b></span>
            </footer>
          </div>
        </section>
      </div>

      {fullScreen && perspective && viewer && (
        <FullScreen onClose={() => setFullScreen(false)}>
          <RenderingViewer key={`full-${perspective.key}`} large {...viewer} />
        </FullScreen>
      )}
    </div>
  );
}

/** Real pixel size of the rendering; null until it has loaded */
function useImageSize(url: string | undefined) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    setSize(null);
    if (!url) return;
    const image = new window.Image();
    image.onload = () => setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = url;
    return () => { image.onload = null; };
  }, [url]);
  return size;
}

function PanelButton({ children, icon, onClick, primary = false, disabled = false }: { children: React.ReactNode; icon: React.ReactNode; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`inline-flex h-[52px] items-center gap-2.5 whitespace-nowrap rounded-[2px] px-6 text-base font-medium transition disabled:cursor-not-allowed disabled:opacity-50 2xl:px-8 [&>svg]:h-5 [&>svg]:w-5 [&>svg]:stroke-[1.5] ${primary ? "bg-[#2563EB] text-white hover:bg-[#1D4ED8]" : "bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]"}`}>
      {icon}{children}
    </button>
  );
}

function SpatialConversion({ project, concept, sqft }: { project: DashboardProject; concept: RenderingConcept; sqft: number | null }) {
  const rows = systemCards(project);
  return (
    <section className="rounded-[3px] border border-[#CBD5E1] bg-[#F0FDF4]">
      <header className="flex flex-col gap-3 border-b border-[#CBD5E1] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <RoundIcon><Layers /></RoundIcon>
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">Spatial Conversion &amp; MEP Transformation Analysis</h3>
            <p className="mt-1 text-xs text-[#475569]">How the raw commercial shell must change to support {conceptName(concept)}.</p>
          </div>
        </div>
        {sqft != null && <span className="w-fit shrink-0 rounded-full bg-[#CBD5E1] px-5 py-3 text-base font-semibold text-[#0F172A]">Property Area: {sqft.toLocaleString("en-US")} RSF</span>}
      </header>

      <div className="p-5">
        <div className="border border-[#CBD5E1] bg-white">
          <h4 className="px-5 py-4 text-xl font-medium text-[#0F172A]">Building Systems Conversion Ledger</h4>
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm leading-[17px] text-[#0F172A]">
                <thead className="bg-[#E2E8F0] uppercase text-[#334155]">
                  <tr className="h-[54px]"><th className="w-[16%] px-5 font-normal">Building Component</th><th className="w-[28%] px-5 font-normal">Raw Shell / Current Condition</th><th className="w-[32%] px-5 font-normal">Architectural Transformation</th><th className="px-5 text-right font-normal">CapEx Responsibility</th></tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.key} className="h-[70px] border-t border-[#CBD5E1] first:border-t-0">
                      <td className="px-5 py-3">{row.name}</td>
                      <td className="px-5 py-3">{row.condition ? <>{row.needsWork ? <span className="text-[#DC2626]">✕ </span> : row.ready ? <span className="text-[#16A34A]">✓ </span> : null}{sentence(row.condition)}</> : "—"}</td>
                      <td className="px-5 py-3">{row.work.length ? row.work.map((item) => <span key={item} className="block"><span className="text-[#16A34A]">✓ </span>{humanize(item)}</span>) : "No work listed"}</td>
                      <td className="px-5 py-3 text-right text-[#16A34A]">{row.responsibility ? humanize(row.responsibility) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="border-t border-[#CBD5E1] px-5 py-8 text-center text-sm text-[#475569]">No building-system details were entered for this property.</p>}
        </div>
      </div>
    </section>
  );
}

export function FullScreen({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="AI rendering studio" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/80 p-4" onClick={onClose}>
      <div className="relative w-full max-w-[1400px]" onClick={(event) => event.stopPropagation()}>
        <button type="button" aria-label="Close" onClick={onClose} className="absolute -top-10 right-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#151D30] hover:bg-[#F1F5FA]"><X className="h-4 w-4" /></button>
        {children}
      </div>
    </div>
  );
}

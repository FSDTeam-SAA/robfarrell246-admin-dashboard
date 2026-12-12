/* eslint-disable @next/next/no-img-element -- renders come from Cloudinary or as data: URLs */
"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, ChevronRight, Copy, Download, Layers, Maximize2, Sparkles, Star, Wand2, X } from "lucide-react";
import { ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { ProjectApiUnavailable } from "./project-api-unavailable";
import RenderingViewer from "./rendering-viewer";
import { conceptName, copyText, costPerSqft, costRange, downloadImage, formatUsd, titleCase } from "./rendering-utils";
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
  const activeConcept = concepts.find((concept) => concept.conceptId === activeConceptId)
    ?? concepts.find((concept) => concept.visualizations.length)
    ?? concepts[0];
  const perspectives = useMemo(() => perspectivesOf(activeConcept), [activeConcept]);
  const perspective = perspectives.find((item) => item.key === perspectiveKey) ?? perspectives[0];
  const sqft = project.property.square_footage_sf ?? project.leaseTerms.rentable_square_footage ?? null;

  useEffect(() => setPerspectiveKey(null), [activeConcept?.conceptId]);

  if (renderingsQuery.isLoading) return <div className="m-3 sm:m-4 lg:m-6"><ApiLoadingSkeleton rows={5} /></div>;
  if (renderingsQuery.isError) return <div className="m-3 sm:m-4 lg:m-6"><ApiErrorState message={renderingsQuery.error.message} onRetry={() => renderingsQuery.refetch()} /></div>;
  if (!activeConcept) return <ProjectApiUnavailable title="Photorealistic AI Tenant Visualizations" message="No AI concepts or renderings have been generated for this project yet. They appear here once the owner runs an AI analysis or concept visualization." />;

  const name = conceptName(activeConcept);
  const range = costRange(activeConcept.cost);
  const prompt = perspective?.visualization.description ?? "";
  const download = () => perspective && downloadImage(perspective.renderUrl, `${activeConcept.conceptId}-${perspective.key}.png`);

  return (
    <div className="mx-3 mt-4 flex flex-col gap-4 sm:mx-4 lg:mx-6">
      <section className="rounded-[5px] border border-[#CBD7E6] bg-white p-4">
        <p className="flex flex-wrap items-center gap-3 text-[9px]">
          <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#EDFCF2] px-1.5 py-0.5 font-medium text-[#08A94E]"><Sparkles className="h-3 w-3" />AI Spatial Intelligence Engine</span>
          <span className="text-[#65758C]">{concepts.length} Architectural Concept Dossier{concepts.length === 1 ? "" : "s"}</span>
        </p>
        <h2 className="mt-2.5 text-[15px] font-bold text-[#151D30]">Photorealistic AI Tenant Visualizations</h2>
        <p className="mt-1 max-w-4xl text-[11px] leading-4 text-[#5D6B82]">Explore how this vacant commercial footprint converts into the top recommended business concepts. Select a concept below to inspect its AI transformations against the original space.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!perspective} onClick={() => setFullScreen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#2861E7] px-4 text-[10px] font-medium text-white hover:bg-[#1F54D0] disabled:cursor-not-allowed disabled:opacity-50"><Wand2 className="h-3.5 w-3.5" />AI Rendering Studio</button>
          <button type="button" disabled={!perspective} onClick={download} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#F5F7FA] px-4 text-[10px] font-medium text-[#27364B] hover:bg-[#EBF0F6] disabled:cursor-not-allowed disabled:opacity-50"><Download className="h-3.5 w-3.5" />Download Rendering</button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {concepts.map((concept) => {
            const active = concept.conceptId === activeConcept.conceptId;
            const views = perspectivesOf(concept).length;
            const perSqft = costPerSqft(concept.cost, sqft);
            return (
              <button type="button" key={concept.conceptId} onClick={() => onConceptChange(concept.conceptId)} className={`flex flex-col rounded-[5px] border p-3 text-left transition ${active ? "border-[#2861E7] shadow-[0_0_0_1px_#2861E7]" : "border-[#D7E0EB] hover:border-[#9FB5D6]"}`}>
                <span className="flex items-center justify-between text-[9px]">
                  <span className={`rounded-[3px] px-1.5 py-0.5 font-medium ${active ? "bg-[#EDFCF2] text-[#08A94E]" : "bg-[#F1F5FA] text-[#46566E]"}`}>Concept #{concept.rank}</span>
                  <span className="text-[#65758C]">Fit Score: <b className="text-[#2861E7]">{concept.fitScore == null ? "—" : `${concept.fitScore} / 100`}</b></span>
                </span>
                <span className="mt-2.5 text-[13px] font-bold text-[#151D30]">{conceptName(concept)}</span>
                <span className="mt-1 line-clamp-3 min-h-[48px] text-[10px] leading-4 text-[#5D6B82]">{concept.rationale || "No rationale was returned for this concept."}</span>
                <span className="mt-3 flex items-center justify-between border-t border-[#EEF2F7] pt-2.5 text-[9px]">
                  <span className={`rounded-[3px] px-1.5 py-0.5 font-medium ${perSqft ? "bg-[#EDFCF2] text-[#08A94E]" : "text-[#8A97AA]"}`}>{perSqft ?? "No cost estimate"}</span>
                  <span className="inline-flex items-center gap-0.5 text-[#65758C]">{views} Perspective{views === 1 ? "" : "s"}<ChevronRight className="h-3 w-3" /></span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {perspective ? (
        <section className="rounded-[5px] border border-[#CBD7E6] bg-white p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-[9px]">
                <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#EDFCF2] px-1.5 py-0.5 font-medium text-[#08A94E]"><Star className="h-2.5 w-2.5 fill-current" />#{activeConcept.rank} Recommended Tenant Match</span>
                {perspective.sourceKind && <span className="text-[#65758C]">· {titleCase(perspective.sourceKind)}</span>}
              </p>
              <h2 className="mt-2 text-[15px] font-bold text-[#151D30]">{perspective.title}</h2>
              {prompt && <p className="mt-1 line-clamp-2 max-w-4xl text-[11px] leading-4 text-[#5D6B82]">{prompt}</p>}
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" disabled={!prompt} onClick={() => copyText(prompt)} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#2861E7] px-4 text-[10px] font-medium text-white hover:bg-[#1F54D0] disabled:cursor-not-allowed disabled:opacity-50"><Copy className="h-3.5 w-3.5" />Copy Prompt</button>
              <button type="button" onClick={() => setFullScreen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#F5F7FA] px-4 text-[10px] font-medium text-[#27364B] hover:bg-[#EBF0F6]"><Maximize2 className="h-3.5 w-3.5" />Full Screen</button>
            </div>
          </div>

          <div className="mt-4">
            <RenderingViewer
              key={perspective.key}
              title={`${name} · ${perspective.title}`}
              subtitle={perspective.visualization.label}
              conceptName={name}
              renderUrl={perspective.renderUrl}
              sourceUrl={perspective.sourceUrl}
              footerTag={range ? `Est. build-out ${range}` : null}
              onDownload={download}
              onFullScreen={() => setFullScreen(true)}
            />
          </div>

          <section className="mt-4 rounded-[5px] border border-[#CBD7E6]">
            <header className="flex flex-col gap-1 border-b border-[#DCE5EF] p-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="flex items-center gap-2 text-[12px] font-semibold text-[#151D30]"><Camera className="h-3.5 w-3.5 text-[#08A94E]" />Architectural Angles for {name}</h3>
              <span className="text-[9px] text-[#65758C]">Click any perspective to load it in the interactive comparison</span>
            </header>
            <div className="grid grid-cols-2 gap-3 p-3 md:grid-cols-3 xl:grid-cols-5">
              {perspectives.map((item) => (
                <button type="button" key={item.key} onClick={() => setPerspectiveKey(item.key)} className={`overflow-hidden rounded-[4px] border text-left transition ${item.key === perspective.key ? "border-[#2861E7] shadow-[0_0_0_1px_#2861E7]" : "border-[#D7E0EB] hover:border-[#9FB5D6]"}`}>
                  <span className="relative block aspect-[16/10] bg-[#E7EDF5]">
                    <img src={item.renderUrl} alt={item.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    {item.sourceKind && <span className="absolute right-1.5 top-1.5 rounded-[3px] bg-[#151D30]/80 px-1.5 py-0.5 text-[8px] text-white">{titleCase(item.sourceKind)}</span>}
                  </span>
                  <span className="block p-2">
                    <span className="block truncate text-[11px] font-semibold text-[#151D30]">{item.title}</span>
                    <span className="block truncate text-[9px] text-[#65758C]">{item.visualization.completedAt ? new Date(item.visualization.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "AI rendering"}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </section>
      ) : (
        <ProjectApiUnavailable title={`${name} Renderings`} message="No AI renderings have been generated for this concept yet." />
      )}

      <SpatialConversion project={project} concept={activeConcept} sqft={sqft} />

      <section className="overflow-hidden rounded-[5px] border border-[#CBD7E6] bg-white">
        <header className="flex flex-col gap-2 border-b border-[#DCE5EF] p-3 text-[9px] text-[#65758C] md:flex-row md:items-center md:justify-between">
          <h3 className="flex items-center gap-2 text-[12px] font-semibold text-[#151D30]"><Sparkles className="h-3.5 w-3.5 text-[#08A94E]" />AI Rendering Parameters</h3>
          <span><b className="text-[#27364B]">Config:</b> {perspective?.visualization.configVersion || "—"}</span>
          <span><b className="text-[#27364B]">Prompt version:</b> {perspective?.visualization.promptVersion || "—"}</span>
        </header>
        <div className="p-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-semibold text-[#151D30]">Synthesized Spatial Prompt:</h4>
            <button type="button" disabled={!prompt} onClick={() => copyText(prompt)} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#D7E0EB] px-3 text-[10px] font-medium text-[#27364B] hover:bg-[#F7F9FC] disabled:cursor-not-allowed disabled:opacity-50"><Copy className="h-3.5 w-3.5" />Copy Prompt</button>
          </div>
          <p className="mt-2 rounded-[4px] border border-[#D7E0EB] p-3 text-[10px] leading-4 text-[#5D6B82]">{prompt || "The AI did not return an architecture description for this rendering."}</p>
        </div>
        <footer className="flex flex-col gap-1.5 border-t border-[#DCE5EF] bg-[#F7F9FC] p-3 text-[10px] text-[#5D6B82] md:flex-row md:justify-between">
          <span>Target Opening Timeline: <b className="text-[#27364B]">{project.preferences.opening_timeline ? titleCase(project.preferences.opening_timeline) : "—"}</b></span>
          <span>Estimated Tenant Net CapEx: <b className="text-[#27364B]">{range ?? "—"}</b></span>
          <span>Landlord TI Contribution: <b className="text-[#27364B]">{project.leaseTerms.landlord_work_contribution == null ? "—" : formatUsd(project.leaseTerms.landlord_work_contribution)}</b></span>
        </footer>
      </section>

      {fullScreen && perspective && (
        <FullScreen onClose={() => setFullScreen(false)}>
          <RenderingViewer
            key={`full-${perspective.key}`}
            large
            title={`${name} · ${perspective.title}`}
            subtitle={perspective.visualization.label}
            conceptName={name}
            renderUrl={perspective.renderUrl}
            sourceUrl={perspective.sourceUrl}
            footerTag={range ? `Est. build-out ${range}` : null}
            onDownload={download}
          />
        </FullScreen>
      )}
    </div>
  );
}

const systemRows: Array<{ key: keyof DashboardProject["systems"]; label: string }> = [
  { key: "electrical", label: "Electrical & Lighting" },
  { key: "hvac", label: "HVAC" },
  { key: "plumbing", label: "Plumbing" },
  { key: "fire_protection", label: "Fire Protection" },
  { key: "gas", label: "Gas" },
];

function SpatialConversion({ project, concept, sqft }: { project: DashboardProject; concept: RenderingConcept; sqft: number | null }) {
  const rows = systemRows
    .map(({ key, label }) => {
      const system = (project.systems[key] ?? {}) as { condition?: string; responsibility?: string; work_needed?: string[] };
      return { label, condition: system.condition, responsibility: system.responsibility, work: system.work_needed ?? [] };
    })
    .filter((row) => row.condition || row.responsibility || row.work.length);
  const range = costRange(concept.cost);

  return (
    <section className="rounded-[5px] border border-[#BFE6CD] bg-[#F1FBF4] p-3">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <Layers className="mt-0.5 h-4 w-4 text-[#08A94E]" />
          <div>
            <h3 className="text-[12px] font-semibold text-[#151D30]">Spatial Conversion &amp; MEP Transformation Analysis</h3>
            <p className="text-[9px] text-[#65758C]">How the raw commercial shell must change to support {conceptName(concept)}.</p>
          </div>
        </div>
        {sqft != null && <span className="w-fit rounded-full bg-[#DCE5EF] px-3 py-1.5 text-[10px] font-semibold text-[#151D30]">Property Area: {sqft.toLocaleString("en-US")} RSF</span>}
      </header>

      <div className="mt-3 overflow-hidden rounded-[4px] border border-[#D7E0EB] bg-white">
        <h4 className="border-b border-[#DCE5EF] px-3 py-2.5 text-[12px] font-semibold text-[#151D30]">Building Systems Conversion Ledger</h4>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[10px]">
              <thead className="bg-[#E7ECF4] text-[9px] uppercase text-[#46566E]">
                <tr><th className="px-3 py-2 font-medium">Building Component</th><th className="px-3 py-2 font-medium">Current Condition</th><th className="px-3 py-2 font-medium">Work Needed</th><th className="px-3 py-2 text-right font-medium">Responsibility</th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-t border-[#EEF2F7] align-top text-[#27364B]">
                    <td className="px-3 py-2.5 font-medium">{row.label}</td>
                    <td className="px-3 py-2.5">{row.condition ? <span className="text-[#D93A3A]">✕ </span> : null}{row.condition ? titleCase(row.condition) : "—"}</td>
                    <td className="px-3 py-2.5">{row.work.length ? row.work.map((item) => <span key={item} className="block"><span className="text-[#08A94E]">✓ </span>{titleCase(item)}</span>) : "—"}</td>
                    <td className="px-3 py-2.5 text-right text-[#08A94E]">{row.responsibility ? titleCase(row.responsibility) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="px-3 py-6 text-center text-[10px] text-[#65758C]">No building-system details were entered for this property.</p>}
      </div>

      {(range || concept.spacePlan?.zones.length) ? (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {range && (
            <div className="rounded-[4px] border border-[#D7E0EB] bg-white p-3">
              <h4 className="text-[11px] font-semibold text-[#151D30]">AI Build-out Cost Estimate</h4>
              <p className="mt-1 text-[15px] font-bold text-[#08A94E]">{range}</p>
              {concept.cost?.creditsUsd ? <p className="text-[9px] text-[#65758C]">After {formatUsd(concept.cost.creditsUsd)} landlord credit</p> : null}
              <ul className="mt-2 space-y-1 text-[10px] text-[#46566E]">{concept.cost?.drivers.map((driver) => <li key={driver}><span className="text-[#08A94E]">✓ </span>{driver}</li>)}</ul>
            </div>
          )}
          {concept.spacePlan?.zones.length ? (
            <div className="rounded-[4px] border border-[#D7E0EB] bg-white p-3">
              <h4 className="text-[11px] font-semibold text-[#151D30]">AI Space Program</h4>
              <ul className="mt-2 space-y-1.5">
                {concept.spacePlan.zones.map((zone) => (
                  <li key={zone.id} className="text-[10px] text-[#46566E]">
                    <span className="flex justify-between"><span>{zone.label}</span><span>{Math.round(zone.sqft).toLocaleString("en-US")} SF · {Math.round(zone.ratio * 100)}%</span></span>
                    <span className="mt-1 block h-1.5 rounded-full bg-[#EEF2F7]"><span className="block h-full rounded-full bg-[#2861E7]" style={{ width: `${Math.min(100, zone.ratio * 100)}%` }} /></span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function FullScreen({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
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

/* eslint-disable @next/next/no-img-element -- renders come from Cloudinary or as data: URLs */
"use client";

import { useState } from "react";
import { CircleCheck, ImageOff, Minimize2, Star, TriangleAlert } from "lucide-react";
import { ProjectApiUnavailable } from "./project-api-unavailable";
import { humanize, landlordTi, projectInsights, projectSqft, systemCards, type Insight } from "./project-overview-insights";
import { FullScreen } from "./project-renderings-panel";
import RenderingViewer from "./rendering-viewer";
import { conceptName, costPerSqft, costRange, downloadImage, formatUsd, pickActiveConcept } from "./rendering-utils";
import { useAnalysisMarket, useAnalysisRenderings, type AnalysisMarket, type DashboardProject, type RenderingConcept } from "./projects-api";

type OverviewProps = { project?: DashboardProject; activeConceptId?: string | null };

export function OverviewPanel({ project, activeConceptId = null }: OverviewProps) {
  if (!project) return <ProjectApiUnavailable title="Project Overview" message="Select a project to load its property analysis data." />;
  return <ProjectOverview project={project} activeConceptId={activeConceptId} />;
}

function ProjectOverview({ project, activeConceptId }: { project: DashboardProject; activeConceptId: string | null }) {
  const renderingsQuery = useAnalysisRenderings(project.id);
  const marketQuery = useAnalysisMarket(project.id);
  const concept = pickActiveConcept(renderingsQuery.data?.concepts ?? [], activeConceptId);
  const systems = systemCards(project);
  const { strengths, risks } = projectInsights(project);
  const demographics = marketQuery.isLoading
    ? "Loading demographics…"
    : marketQuery.isError
      ? "Demographics could not be loaded."
      : describeDemographics(marketQuery.data);

  return (
    <div className="mx-3 mt-6 grid gap-5 sm:mx-4 lg:mx-6 xl:grid-cols-[minmax(0,1.39fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="rounded-[3px] border border-[#CBD5E1] bg-white">
          <div className="border-b border-[#CBD5E1] p-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {concept && (
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#16A34A]">
                  <Star className="h-3 w-3 fill-current" />#{concept.rank} Recommended Archetype{concept.fitScore != null && ` (${concept.fitScore}/100 Fit)`}
                </span>
              )}
              <span className="text-sm font-medium text-[#475569]">{humanize(project.spaceType)}</span>
            </div>
            <h2 className="mt-3 text-xl font-semibold text-[#0F172A]">{concept ? conceptName(concept) : renderingsQuery.isLoading ? "Loading AI results…" : renderingsQuery.isError ? "AI results could not be loaded" : "No AI concept generated yet"}</h2>
            <p className="mt-2 text-base leading-5 text-[#475569]">{concept?.rationale || project.property.previous_use || project.property.previous_tenant || "No further detail provided."}</p>
          </div>

          <div className="p-5">
            <div className="rounded-[8px] bg-[#F1F5F9] p-3">
              <h3 className="text-base font-semibold text-[#2563EB]">Target Demographic Alignment:</h3>
              <p className="mt-1.5 text-sm text-[#475569]">{demographics}</p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 2xl:grid-cols-4">
              <Metric label="Fit Score" value={concept?.fitScore == null ? null : `${concept.fitScore} / 100`} color="text-[#16A34A]" />
              <Metric label="Est. CapEx / SF" value={concept ? costPerSqft(concept.cost, projectSqft(project)) : null} color="text-[#0F172A]" />
              <Metric label="Landlord TI" value={landlordTi(project)} color="text-[#2563EB]" />
              {/* The backend has no payback estimate yet */}
              <Metric label="Payback ROI" value={null} color="text-[#16A34A]" />
            </dl>
            <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-[#CBD5E1] pt-3 text-sm text-[#475569]">
              <span>Timeline to Opening: <b className="font-semibold">{project.preferences.opening_timeline ? humanize(project.preferences.opening_timeline) : "—"}</b></span>
              <span>Report Status: <b className="font-semibold">{project.status}</b></span>
            </div>
          </div>
        </section>

        <section className="rounded-[3px] border border-[#CBD5E1] bg-white">
          <h2 className="border-b border-[#CBD5E1] px-5 py-4 text-xl font-semibold text-[#0F172A]">Physical Infrastructure &amp; MEP Feasibility Audit</h2>
          {systems.length ? (
            <div className="grid gap-3 p-5 md:grid-cols-2 2xl:grid-cols-3">
              {systems.map((system) => (
                <article key={system.key} className={`rounded-[8px] border border-[#CBD5E1] p-4 ${system.ready ? "bg-[#F0FDF4]" : "bg-[#EFF6FF]"}`}>
                  <h3 className={`flex items-start gap-2 border-b border-[#CBD5E1] pb-2 text-sm font-medium ${system.ready ? "text-[#16A34A]" : "text-[#2563EB]"}`}><CircleCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />{system.title}</h3>
                  <p className="mt-4 text-xs leading-[15px] text-[#475569]">{system.description}</p>
                </article>
              ))}
            </div>
          ) : <p className="p-5 text-sm text-[#475569]">No building-system details were entered for this property.</p>}
        </section>

        <div className="grid flex-1 gap-5 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          <InsightList title="Core Conversion Strengths" items={strengths} empty="No strengths can be read from the saved property details." tone="strength" />
          <InsightList title="Identified Commercial Risks & Mitigations" items={risks} empty="No risks can be read from the saved property details." tone="risk" />
        </div>
      </div>

      <ConceptPreview key={concept?.conceptId} concept={concept} loading={renderingsQuery.isLoading} />
    </div>
  );
}

function describeDemographics(market: AnalysisMarket | null | undefined) {
  if (!market) return "No market analysis has been run for this project yet.";
  const tractHasData = market.tract.medianAge != null || market.tract.medianHouseholdIncome != null || market.tract.totalPopulation != null;
  const area = tractHasData ? market.tract : market.county;
  const facts = [
    area.medianAge != null && `median age ${area.medianAge}`,
    area.medianHouseholdIncome != null && `median household income ${formatUsd(area.medianHouseholdIncome)}`,
    area.totalPopulation != null && `${area.totalPopulation.toLocaleString("en-US")} residents`,
  ].filter(Boolean).join(", ");
  if (!facts) return market.summary || "The market analysis returned no demographics.";
  return `${tractHasData ? "Surrounding census tract" : "Surrounding county"}: ${facts}${market.acsYear ? ` (ACS ${market.acsYear})` : ""}.`;
}

function Metric({ label, value, color }: { label: string; value: string | null; color: string }) {
  return (
    <div className="rounded-[8px] bg-[#F1F5F9] px-2 py-3 text-center">
      <dt className="text-sm text-[#475569]">{label}</dt>
      <dd className={`mt-1 text-base font-semibold ${value ? color : "text-[#64748B]"}`}>{value ?? "—"}</dd>
    </div>
  );
}

function InsightList({ title, items, empty, tone }: { title: string; items: Insight[]; empty: string; tone: "strength" | "risk" }) {
  const Icon = tone === "strength" ? CircleCheck : TriangleAlert;
  const color = tone === "strength" ? "text-[#16A34A]" : "text-[#F59E0B]";
  return (
    <section className="rounded-[6px] border border-[#CBD5E1] bg-white p-4">
      <h2 className={`border-b border-[#CBD5E1] pb-2 text-base font-semibold ${color}`}>{title}</h2>
      {items.length ? (
        <ul className="mt-4 space-y-4">
          {items.map((item) => (
            <li key={item.title} className="flex items-start gap-1.5 text-sm leading-[17px] text-[#475569]">
              <Icon className={`h-4 w-4 shrink-0 ${color}`} strokeWidth={1.5} />
              <span><b className="font-semibold">{item.title}:</b> {item.text}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-[#475569]">{empty}</p>}
    </section>
  );
}

function ConceptPreview({ concept, loading }: { concept: RenderingConcept | undefined; loading: boolean }) {
  const [fullScreen, setFullScreen] = useState(false);
  const visualization = concept?.visualizations[0];
  const image = visualization?.images[0];

  if (!concept || !visualization || !image) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center border border-[#CBD5E1] bg-[#E2E8F0] p-6 text-center">
        <ImageOff className="h-8 w-8 text-[#475569]" strokeWidth={1.5} />
        <p className="mt-3 text-sm font-medium text-[#475569]">{loading ? "Loading rendering…" : "No AI rendering for this concept yet"}</p>
      </div>
    );
  }

  const name = conceptName(concept);
  const range = costRange(concept.cost);
  return (
    <div className="relative min-h-[420px] overflow-hidden border border-[#CBD5E1] bg-[#E2E8F0]">
      <img src={image.url} alt={`AI rendering of ${name}`} className="absolute inset-0 h-full w-full object-cover" />
      <button type="button" onClick={() => setFullScreen(true)} className="absolute left-4 top-4 inline-flex h-14 items-center gap-3 rounded-[2px] border border-white bg-black/40 px-8 text-base font-medium text-white transition hover:bg-black/60">
        <Minimize2 className="h-5 w-5" strokeWidth={1.5} />Full Preview
      </button>
      {fullScreen && (
        <FullScreen onClose={() => setFullScreen(false)}>
          <RenderingViewer
            large
            title={name}
            subtitle={visualization.label}
            conceptName={name}
            renderUrl={image.url}
            sourceUrl={image.sourceUrl}
            footerTag={range ? `Est. build-out ${range}` : null}
            onDownload={() => downloadImage(image.url, `${concept.conceptId}.png`)}
          />
        </FullScreen>
      )}
    </div>
  );
}

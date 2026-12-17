"use client";

import { ChevronRight, MapPin, Sparkles } from "lucide-react";
import type { ProjectTab } from "./project-detail-data";
import { projectTabs } from "./project-detail-data";
import ProjectHeaderActions from "./project-header-actions";
import { askingRent, landlordTi, projectSqft } from "./project-overview-insights";
import { conceptName, costPerSqft, pickActiveConcept } from "./rendering-utils";
import { useAnalysisRenderings, type DashboardProject } from "./projects-api";

type HeaderProps = { project: DashboardProject; tab: ProjectTab; onTabChange: (tab: ProjectTab) => void; onBack: () => void; activeConceptId: string | null; onConceptChange: (conceptId: string) => void };

export default function ProjectDetailHeader({ project, tab, onTabChange, onBack, activeConceptId, onConceptChange }: HeaderProps) {
  const region = (project.property.state_county ?? "").split("/").map((part) => part.trim()).filter(Boolean).reverse();
  const ti = landlordTi(project);
  const facts = [project.squareFootage !== "—" && project.squareFootage, project.leaseTerms.asking_base_rent != null && `Asking ${askingRent(project)}`, ti && `TI ${ti}`].filter(Boolean).join(" • ");

  return (
    <>
      <header className="mx-3 flex flex-col gap-5 pt-6 sm:mx-4 lg:mx-6 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-left text-sm font-medium text-[#475569] hover:text-[#2563EB]">Projects<ChevronRight className="h-4 w-4 shrink-0" /><span className="font-semibold text-[#2563EB]">{project.location === "—" ? project.address : project.location}</span></button>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <strong className="font-semibold text-[#0F172A]">{project.address}{project.location !== "—" ? ` - ${project.location}` : ""}</strong>
            <span className="rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-xs font-medium text-[#2563EB]">Property Analysis</span>
            <span className="inline-flex items-center gap-1 rounded border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#16A34A]"><i className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />{project.status}</span>
          </div>
          <h1 className="mt-4 flex items-start gap-2 text-xl font-semibold leading-6 text-[#0F172A]"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" strokeWidth={1.75} />{[project.address, ...region].join(", ")}</h1>
          {facts && <p className="mt-4 text-sm font-medium text-[#475569]">{facts}</p>}
        </div>
        <ProjectHeaderActions project={project} activeConceptId={activeConceptId} />
      </header>
      <TenantOpportunities project={project} activeConceptId={activeConceptId} onConceptChange={onConceptChange} />
      <nav aria-label="Project sections" className="mx-3 mt-6 flex justify-between overflow-x-auto 2xl:gap-1 rounded-[3px] border border-[#E2E8F0] bg-white p-1.5 sm:mx-4 lg:mx-6">
        {projectTabs.map((item) => <button type="button" key={item} aria-current={tab === item ? "page" : undefined} onClick={() => onTabChange(item)} className={`h-9 shrink-0 whitespace-nowrap rounded-[3px] px-1.5 text-[13px] font-medium transition 2xl:px-3 2xl:text-sm min-[1800px]:px-5 min-[1800px]:text-base ${tab === item ? "bg-[#2563EB] text-white" : "text-[#475569] hover:text-[#2563EB]"}`}>{item}</button>)}
      </nav>
    </>
  );
}

function TenantOpportunities({ project, activeConceptId, onConceptChange }: { project: DashboardProject; activeConceptId: string | null; onConceptChange: (conceptId: string) => void }) {
  const { data, isLoading, isError } = useAnalysisRenderings(project.id);
  const concepts = (data?.concepts ?? []).slice(0, 3);
  const active = pickActiveConcept(data?.concepts ?? [], activeConceptId);
  const status = isLoading ? "Loading AI results…" : isError ? "AI results could not be loaded." : concepts.length ? null : "No AI concepts have been generated yet.";

  return (
    <section className="mx-3 mt-6 rounded-[8px] bg-[#E2E8F0] p-4 sm:mx-4 lg:mx-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <h2 className="flex items-center gap-4 font-semibold text-[#0F172A]"><Sparkles className="h-6 w-6 shrink-0" strokeWidth={1.5} />AI Evaluated Tenant Opportunities{concepts.length ? ` (${concepts.length} Concept${concepts.length === 1 ? "" : "s"} Ranked)` : ""}</h2>
        {status ? <span className="text-[#475569]">{status}</span> : active && <span className="font-medium text-[#2563EB]">Active: Concept #{active.rank}</span>}
      </div>
      {concepts.length > 0 && (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {concepts.map((concept) => {
            const isActive = concept.conceptId === active?.conceptId;
            const perSqft = costPerSqft(concept.cost, projectSqft(project));
            return (
              <button type="button" key={concept.conceptId} aria-pressed={isActive} onClick={() => onConceptChange(concept.conceptId)} className={`flex items-center justify-between gap-3 rounded-[8px] border-2 px-3.5 py-3 text-left transition ${isActive ? "border-[#2563EB] bg-white" : "border-transparent bg-[#F1F5F9] hover:border-[#93C5FD]"}`}>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5 text-sm text-[#475569]">
                    <span className={`rounded-[6px] px-2 py-0.5 text-xs font-semibold ${isActive ? "bg-[#F0FDF4] text-[#16A34A]" : "bg-[#EFF6FF] text-[#2563EB]"}`}>#{concept.rank} Match</span>
                    {perSqft && <span>Est. {perSqft}</span>}
                  </span>
                  <span title={conceptName(concept)} className="mt-1.5 line-clamp-2 text-base font-semibold leading-6 text-[#0F172A] 2xl:text-xl 2xl:leading-6">{conceptName(concept)}</span>
                </span>
                <span className="shrink-0">
                  <span className="block whitespace-nowrap text-base font-bold text-[#16A34A] 2xl:text-lg">{concept.fitScore == null ? "—" : `${concept.fitScore} / 100`}</span>
                  <span className="mt-1.5 block text-sm text-[#475569]">Fit Score</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { DataCard, DataTable, FilterTabs, Pill, type Tone } from "./project-data-card";
import { askingRent, humanize, projectSqft } from "./project-overview-insights";
import { conceptName, costBreakdown, costRange, formatUsd, pickActiveConcept } from "./rendering-utils";
import { useAnalysisMarket, useAnalysisRenderings, type AnalysisMarket, type DashboardProject, type RenderingConcept } from "./projects-api";

type Source = "user" | "external" | "modeled";
type DataPoint = { label: string; value: string; source: Source; sourceLabel: string; note: string; status?: string };

const filters = [
  { value: "all", label: "All Sources" },
  { value: "user", label: "User Provided" },
  { value: "external", label: "External APIs" },
  { value: "modeled", label: "Modeled Assumptions" },
] as const;

const sourceStyle: Record<Source, { tone: Tone; status: string; detail: string; color: string }> = {
  user: { tone: "blue", status: "Provided", detail: "Entered by owner", color: "#16A34A" },
  external: { tone: "green", status: "Official", detail: "External data", color: "#16A34A" },
  modeled: { tone: "amber", status: "Estimated", detail: "AI model output", color: "#D97706" },
};

function dataPoints(project: DashboardProject, market: AnalysisMarket | null | undefined, concept: RenderingConcept | undefined): DataPoint[] {
  const rows: DataPoint[] = [];
  const add = (source: Source, sourceLabel: string, label: string, value: string | false | null | undefined, note: string, status?: string) => {
    if (value) rows.push({ label, value, source, sourceLabel, note, status });
  };
  const { property, leaseTerms: lease, spaceCondition: space, systems } = project;
  const sqft = projectSqft(project);

  add("user", "User Provided Lease Specs", "Rentable Square Footage", sqft != null && `${sqft.toLocaleString("en-US")} RSF`, "Area saved with the property analysis");
  add("user", "User Provided Lease Specs", "Asking Base Rent", lease.asking_base_rent != null && askingRent(project), lease.desired_lease_term ? `Desired term: ${humanize(lease.desired_lease_term)}` : "Lease terms saved with the property analysis");
  add("user", "User Provided Lease Specs", "Landlord Contribution", lease.landlord_work_contribution != null && formatUsd(lease.landlord_work_contribution), lease.tenant_improvement_level ? `Improvement level: ${humanize(lease.tenant_improvement_level)}` : "Landlord work contribution");
  add("user", "User Provided Space Specs", "Current Condition", space.current_condition && humanize(space.current_condition), property.previous_use ? `Previous use: ${property.previous_use}` : "Condition at time of analysis");
  add("user", "User Provided Space Specs", "Ceiling Height", space.ceiling_height_ft != null && `${space.ceiling_height_ft} ft`, "Clear height saved with the property analysis");
  add("user", "User Provided Space Specs", "Electrical Service", systems.electrical?.existing_service && humanize(systems.electrical.existing_service), systems.electrical?.condition ? `Condition: ${humanize(systems.electrical.condition)}` : "Existing service");

  if (market) {
    const inTract = market.tract.totalPopulation != null || market.tract.medianHouseholdIncome != null;
    const area = inTract ? market.tract : market.county;
    const source = `US Census ACS${market.acsYear ? ` ${market.acsYear}` : ""}`;
    const note = inTract ? "Census tract estimate" : "County estimate";
    add("external", source, "Trade Area Household Income", area.medianHouseholdIncome != null && formatUsd(area.medianHouseholdIncome), `${note}, median`);
    add("external", source, "Trade Area Population", area.totalPopulation != null && area.totalPopulation.toLocaleString("en-US"), note);
    add("external", source, "Median Age", area.medianAge != null && `${area.medianAge} Yrs`, note);
    for (const ring of market.competitorCountsByRadius) add("external", "Places Search Data", `Competitors Within ${ring.miles} mi`, String(ring.count), "Operators found by the market analysis", "Third-Party");
  }

  for (const item of concept?.fit?.subscores ?? []) add("modeled", "AI Fit Model", humanize(item.key), item.score != null && `${item.score} / 100`, item.weight == null ? "Fit score factor" : `${Math.round(item.weight * 100)}% of the overall fit score`);
  add("modeled", "AI Cost Model", "Net Build-Out Cost", concept && costRange(concept.cost), concept?.cost?.drivers[0] ?? "Estimated range after landlord credit");
  return rows;
}

export default function ProjectFitScorePanel({ project, activeConceptId }: { project: DashboardProject; activeConceptId: string | null }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const renderings = useAnalysisRenderings(project.id);
  const market = useAnalysisMarket(project.id);

  const failed = [renderings, market].find((query) => query.isError);
  if (failed) return <div className="mx-3 mt-6 sm:mx-4 lg:mx-6"><ApiErrorState message={failed.error?.message ?? "Request failed"} onRetry={() => failed.refetch()} /></div>;
  if (renderings.isPending || market.isPending) return <div className="mx-3 mt-6 sm:mx-4 lg:mx-6"><ApiLoadingSkeleton rows={6} /></div>;

  const concept = pickActiveConcept(renderings.data?.concepts ?? [], activeConceptId);
  const cost = concept && costBreakdown(concept.cost);
  const rows = dataPoints(project, market.data, concept).filter((row) => filter === "all" || row.source === filter);
  const description = concept
    ? `Every input behind the ${concept.fitScore == null ? "fit score" : `${concept.fitScore}/100 fit score`} for ${conceptName(concept)}, with its source.`
    : "Inputs saved for this property. No AI concept has been scored yet.";

  return (
    <DataCard title="Fit Score Data Sources & Verification" description={description} totalLabel="Expected Total:" total={cost ? formatUsd(cost.net.mid) : "—"}>
      <FilterTabs label="Filter by source" options={filters} value={filter} onChange={setFilter} />
      <DataTable
        columns={[{ label: "Data Point", className: "w-[22%] text-left" }, { label: "Value", className: "w-[16%] text-center" }, { label: "Source Type", className: "w-[19%] text-center" }, { label: "Verification", className: "w-[15%] text-left" }, { label: "Compliance Notes", className: "text-left" }]}
        empty={rows.length ? null : "No data from this source yet."}
      >
        {rows.map((row) => {
          const style = sourceStyle[row.source];
          return (
            <tr key={`${row.source}-${row.label}`} className="h-[58px] border-t border-[#CBD5E1]">
              <td className="px-[22px]">{row.label}</td>
              <td className="px-[22px] text-center">{row.value}</td>
              <td className="px-[22px] text-center"><Pill tone={style.tone}>{row.sourceLabel}</Pill></td>
              <td className="px-[22px]">
                <span className="flex items-center gap-2">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px]" style={{ borderColor: style.color, color: style.color }}>{row.source === "modeled" ? <b className="text-[10px] font-semibold text-[#0F172A]">AI</b> : <Check className="h-4 w-4" />}</span>
                  <span className="leading-4"><span className="block font-medium" style={{ color: style.color }}>{row.status ?? style.status}</span><span className="block whitespace-nowrap text-[11px] text-[#475569]">{style.detail}</span></span>
                </span>
              </td>
              <td className="px-[22px] text-[#64748B]">{row.note}</td>
            </tr>
          );
        })}
      </DataTable>
    </DataCard>
  );
}

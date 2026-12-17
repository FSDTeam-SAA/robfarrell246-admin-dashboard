"use client";

import { AlertTriangle } from "lucide-react";
import { useAnalysisRenderings } from "./projects-api";
import { costRange, formatUsd, pickActiveConcept } from "./rendering-utils";

/** AI build-out cost and space program of the active concept */
export default function ProjectCapexEstimate({ projectId, activeConceptId }: { projectId: string; activeConceptId: string | null }) {
  const { data, isLoading, isError } = useAnalysisRenderings(projectId);
  const concept = pickActiveConcept(data?.concepts ?? [], activeConceptId);
  const range = concept ? costRange(concept.cost) : null;
  const zones = concept?.spacePlan?.zones ?? [];

  if (isLoading) return <p className="text-sm text-[#475569]">Loading AI cost estimate…</p>;
  if (isError) return <p className="text-sm text-[#DC2626]">The AI cost estimate could not be loaded.</p>;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {range ? (
        <section className="rounded-[4px] border border-[#CBD5E1] p-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">AI Build-out Cost Estimate</h3>
          <p className="mt-1 text-xl font-semibold text-[#16A34A]">{range}</p>
          {concept?.cost?.creditsUsd ? <p className="text-xs text-[#475569]">After {formatUsd(concept.cost.creditsUsd)} landlord credit</p> : null}
          <ul className="mt-2 space-y-1 text-sm text-[#475569]">{concept?.cost?.drivers.map((driver) => <li key={driver}><span className="text-[#16A34A]">✓ </span>{driver}</li>)}</ul>
        </section>
      ) : (
        <section className="rounded-[4px] border border-[#F59E0B] bg-[#FFFBEB] p-4 text-sm text-[#475569]">
          <p className="font-semibold text-[#B45309]"><AlertTriangle className="mr-1 inline h-4 w-4" />No CapEx estimate yet</p>
          <p className="mt-1">No AI cost estimate has been run for this concept.</p>
        </section>
      )}
      {zones.length > 0 && (
        <section className="rounded-[4px] border border-[#CBD5E1] p-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">AI Space Program</h3>
          <ul className="mt-2 space-y-2 text-sm text-[#475569]">
            {zones.map((zone) => (
              <li key={zone.id}>
                <span className="flex justify-between gap-2"><span>{zone.label}</span><span>{Math.round(zone.sqft).toLocaleString("en-US")} SF · {Math.round(zone.ratio * 100)}%</span></span>
                <span className="mt-1 block h-1.5 rounded-full bg-[#E2E8F0]"><span className="block h-full rounded-full bg-[#2563EB]" style={{ width: `${Math.min(100, zone.ratio * 100)}%` }} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

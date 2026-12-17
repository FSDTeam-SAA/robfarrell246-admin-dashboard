"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { DataCard, DataTable, FilterTabs, Pill, type Tone } from "./project-data-card";
import { formatUsd, titleCase } from "./rendering-utils";
import { useAnalysisVersions, type AnalysisVersion, type DashboardProject } from "./projects-api";

const filters = [
  { value: "all", label: "All Versions" },
  { value: "completed", label: "Completed" },
  { value: "running", label: "In Progress" },
  { value: "failed", label: "Failed" },
] as const;
type Filter = (typeof filters)[number]["value"];

const groupOf = (status: AnalysisVersion["status"]): Filter =>
  status === "completed" || status === "partial" ? "completed" : status === "failed" ? "failed" : "running";
const statusTone: Record<AnalysisVersion["status"], Tone> = { completed: "green", partial: "amber", running: "blue", pending: "slate", failed: "red" };
const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const versionName = (version: AnalysisVersion) => `Analysis V${version.version}.0`;
const typeName = (version: AnalysisVersion) => (version.type === "analysis_run" ? "Full analysis" : "Concepts only");
const nameOf = (concept: AnalysisVersion["concepts"][number]) => concept.name || (concept.conceptId ? titleCase(concept.conceptId) : "—");
const credits = (value: number | null) => (value == null ? "—" : `${value.toLocaleString("en-US")} Credit${value === 1 ? "" : "s"}`);

export default function ProjectVersionHistoryPanel({ project }: { project: DashboardProject }) {
  const query = useAnalysisVersions(project.id);
  const [filter, setFilter] = useState<Filter>("all");
  const [opened, setOpened] = useState<AnalysisVersion | null>(null);

  if (query.isPending) return <div className="mx-3 mt-6 sm:mx-4 lg:mx-6"><ApiLoadingSkeleton rows={4} /></div>;
  if (query.isError) return <div className="mx-3 mt-6 sm:mx-4 lg:mx-6"><ApiErrorState message={query.error.message} onRetry={() => query.refetch()} /></div>;

  const versions = query.data ?? [];
  const visible = versions.filter((version) => filter === "all" || groupOf(version.status) === filter);
  const totalCredits = versions.reduce((sum, version) => sum + (version.creditsCharged ?? 0), 0);

  return (
    <DataCard title="Analysis Version History" description={`Every AI analysis run for ${project.address}, newest first.`} totalLabel="Credits Used:" total={totalCredits.toLocaleString("en-US")}>
      <FilterTabs label="Filter by status" options={filters} value={filter} onChange={setFilter} />
      <DataTable
        columns={[{ label: "Data Point", className: "w-[17%] text-left" }, { label: "Date" }, { label: "Top Concept", className: "w-[23%] text-center" }, { label: "Fit Score" }, { label: "Credits Used" }, { label: "Status" }, { label: "Actions" }]}
        empty={visible.length ? null : versions.length ? "No versions with this status." : "No AI analysis has been run for this project yet."}
      >
        {visible.map((version) => {
          const top = version.concepts[0];
          return (
            <tr key={version.runId} className="h-[58px] border-t border-[#CBD5E1] text-center">
              <td className="px-[22px] text-left">{versionName(version)}{version.type === "concepts" && " (Concepts only)"}</td>
              <td className="px-[22px] text-sm"><span className="inline-flex items-center gap-2 whitespace-nowrap"><Clock className="h-4 w-4" strokeWidth={1.5} />{formatDate(version.completedAt ?? version.createdAt)}</span></td>
              <td className="px-[22px]">{top ? nameOf(top) : "—"}</td>
              <td className="px-[22px] font-medium text-[#15803D]">{top?.fitScore == null ? "—" : `${top.fitScore}/100`}</td>
              <td className="px-[22px] text-[#64748B]">{credits(version.creditsCharged)}</td>
              <td className="px-[22px]"><Pill tone={statusTone[version.status]}>{version.status}</Pill></td>
              <td className="px-[22px]"><button type="button" onClick={() => setOpened(version)} aria-label={`View ${versionName(version)}`} className="rounded-[4px] bg-[#EFF6FF] px-2 py-0.5 font-medium text-[#2563EB] transition hover:bg-[#DBEAFE]">View</button></td>
            </tr>
          );
        })}
      </DataTable>

      <Dialog open={opened !== null} onOpenChange={(open) => { if (!open) setOpened(null); }}>
        {opened && (
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-[#CBD5E1] bg-white text-[#0F172A]">
            <DialogHeader>
              <DialogTitle>{versionName(opened)}</DialogTitle>
              <DialogDescription className="text-[#475569]">{typeName(opened)} · {formatDate(opened.completedAt ?? opened.createdAt)} · {credits(opened.creditsCharged)}</DialogDescription>
            </DialogHeader>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <Fact label="Status" value={titleCase(opened.status)} />
              <Fact label="Net build-out" value={opened.cost?.lowUsd != null && opened.cost.highUsd != null ? `${formatUsd(opened.cost.lowUsd)} – ${formatUsd(opened.cost.highUsd)}` : "—"} />
              <Fact label="Config / prompt" value={`${opened.configVersion ?? "—"} / ${opened.promptVersion ?? "—"}`} />
            </dl>
            {opened.concepts.length ? (
              <ol className="space-y-3">
                {opened.concepts.map((concept) => (
                  <li key={concept.rank} className="rounded-[8px] border border-[#CBD5E1] p-4">
                    <p className="flex items-start justify-between gap-3 text-base font-semibold"><span>#{concept.rank} {nameOf(concept)}</span><span className="shrink-0 text-[#16A34A]">{concept.fitScore == null ? "—" : `${concept.fitScore}/100`}</span></p>
                    {concept.rationale && <p className="mt-1.5 text-sm text-[#475569]">{concept.rationale}</p>}
                  </li>
                ))}
              </ol>
            ) : <p className="text-sm text-[#475569]">{groupOf(opened.status) === "running" ? "This run has not finished yet." : "This run returned no concepts."}</p>}
          </DialogContent>
        )}
      </Dialog>
    </DataCard>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="rounded-[8px] bg-[#F1F5F9] p-3"><dt className="text-xs text-[#475569]">{label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>;
}

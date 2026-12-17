"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileDown, Loader2, Repeat, Share2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ReportPrintJob, shareBrief, useReportData } from "./project-report-print";
import { isRunActive, useAnalysisVersions, useRerunAnalysis, type DashboardProject } from "./projects-api";

export default function ProjectHeaderActions({ project, activeConceptId }: { project: DashboardProject; activeConceptId: string | null }) {
  const { data, isPending, failed } = useReportData(project, activeConceptId);
  const [printing, setPrinting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const rerun = useRerunAnalysis(project.id);
  const running = useRunningAnalysis(project.id) || rerun.isPending;
  const finishPrinting = useCallback(() => setPrinting(false), []);

  const withReport = (action: () => void) => () => {
    if (!failed) return action();
    toast.error(failed.error?.message ?? "Report data could not be loaded");
    failed.refetch();
  };
  const startRerun = () => {
    setConfirming(false);
    rerun.mutate(undefined, {
      onSuccess: () => toast.success("Analysis started. Results will update here when it finishes."),
      onError: (error) => toast.error(error.message),
    });
  };

  return (
    <div className="flex shrink-0 flex-wrap gap-3 2xl:gap-4">
      <Action label={printing ? "Preparing…" : "Download Report"} icon={<FileDown />} busy={printing} disabled={isPending} title="Save the feasibility report as a PDF" onClick={withReport(() => setPrinting(true))} />
      <Action label="Share Brief" icon={<Share2 />} disabled={isPending} title="Copy a text summary of this report" onClick={withReport(() => shareBrief(data))} />
      <Action label={running ? "Analyzing…" : "Re-run Analysis"} icon={<Repeat />} busy={running} title="Run the full AI analysis again" onClick={() => setConfirming(true)} primary />

      {printing && <ReportPrintJob data={data} onDone={finishPrinting} />}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="max-w-md border-[#CBD5E1] bg-white text-[#0F172A]">
          <DialogHeader>
            <DialogTitle>Re-run analysis?</DialogTitle>
            <DialogDescription className="text-[#475569]">This runs the full AI analysis again for {project.address}. The new results replace the ones shown here, and earlier runs stay in Version History. The project owner is not charged credits.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:space-x-0">
            <button type="button" onClick={() => setConfirming(false)} className="h-11 border border-[#E2E8F0] bg-[#F1F5F9] px-5 text-sm font-medium transition hover:bg-[#E2E8F0]">Cancel</button>
            <button type="button" onClick={startRerun} className="h-11 bg-[#2563EB] px-5 text-sm font-medium text-white transition hover:bg-[#1D4ED8]">Re-run Analysis</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Whether a full analysis is in progress; reloads the AI results and reports the outcome when it ends */
function useRunningAnalysis(projectId: string) {
  const queryClient = useQueryClient();
  const { data: versions } = useAnalysisVersions(projectId);
  const watched = useRef<string | null>(null);
  const active = versions?.find(isRunActive);

  useEffect(() => {
    if (active) {
      watched.current = active.runId;
      return;
    }
    const finished = versions?.find((version) => version.runId === watched.current);
    if (!finished) return;
    watched.current = null;
    if (finished.status === "completed" || finished.status === "partial") {
      for (const key of ["analysis-renderings", "analysis-market", "analysis-report"]) queryClient.invalidateQueries({ queryKey: [key, projectId] });
      toast.success(finished.status === "partial" ? "Analysis finished, but some sections are missing." : "Analysis finished. Results are up to date.");
    } else if (finished.status === "failed") {
      toast.error("The analysis failed. The previous results are still shown.");
    } else {
      toast.error("The analysis has not responded for 30 minutes. You can run it again.");
    }
  }, [active, versions, projectId, queryClient]);

  return Boolean(active);
}

type ActionProps = { label: string; icon: React.ReactNode; title: string; onClick: () => void; busy?: boolean; disabled?: boolean; primary?: boolean };

function Action({ label, icon, title, onClick, busy = false, disabled = false, primary = false }: ActionProps) {
  return (
    <button type="button" title={title} disabled={busy || disabled} aria-busy={busy} onClick={onClick} className={`inline-flex h-11 items-center gap-2.5 whitespace-nowrap px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 2xl:h-[52px] 2xl:px-8 2xl:text-base [&>svg]:h-5 [&>svg]:w-5 [&>svg]:stroke-[1.5] ${primary ? "bg-[#2563EB] text-white enabled:hover:bg-[#1D4ED8]" : "border border-[#E2E8F0] bg-[#F1F5F9] text-[#0F172A] enabled:hover:bg-[#E2E8F0]"}`}>
      {busy ? <Loader2 className="animate-spin" /> : icon}{label}
    </button>
  );
}

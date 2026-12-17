"use client";

import { useState } from "react";
import { Montserrat } from "next/font/google";
import { ApiEmptyState, ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { ProjectAssumptionsPanel } from "./project-detail-analysis";
import ProjectBudgetPanel from "./project-budget-panel";
import { CompetitionPanel, MarketPanel } from "./project-market-panels";
import { type ProjectTab } from "./project-detail-data";
import ProjectDetailHeader from "./project-detail-header";
import { OverviewPanel } from "./project-detail-overview";
import ProjectRenderingsPanel from "./project-renderings-panel";
import ProjectFitScorePanel from "./project-fit-score-panel";
import ProjectReportPanel from "./project-report-panel";
import ProjectVersionHistoryPanel from "./project-version-history-panel";
import { usePropertyAnalysis } from "./projects-api";

const montserrat = Montserrat({ subsets: ["latin"] });

export default function ProjectDetail({ projectId, onBack }: { projectId: string; onBack: () => void }) {
  const [tab, setTab] = useState<ProjectTab>("Overview");
  const [activeConceptId, setActiveConceptId] = useState<string | null>(null);
  const projectQuery = usePropertyAnalysis(projectId);

  if (projectQuery.isLoading) return <section className="min-h-screen bg-[#F5F8FB] p-4 sm:p-6"><ApiLoadingSkeleton rows={6} /></section>;
  if (projectQuery.isError) return <section className="min-h-screen bg-[#F5F8FB] p-4 sm:p-6"><ApiErrorState message={projectQuery.error.message} onRetry={() => projectQuery.refetch()} /></section>;
  if (!projectQuery.data) return <section className="min-h-screen bg-[#F5F8FB] p-4 sm:p-6"><ApiEmptyState message="Project not found." /></section>;

  return <section data-project-font={montserrat.className} className={`${montserrat.className} min-h-screen bg-[#F5F8FB] pb-8`}><ProjectDetailHeader project={projectQuery.data} tab={tab} onTabChange={setTab} onBack={onBack} activeConceptId={activeConceptId} onConceptChange={setActiveConceptId} />{tab === "Overview" && <OverviewPanel project={projectQuery.data} activeConceptId={activeConceptId} />}{tab === "AI Renderings" && <ProjectRenderingsPanel project={projectQuery.data} activeConceptId={activeConceptId} onConceptChange={setActiveConceptId} />}{tab === "Market & Demographics" && <MarketPanel project={projectQuery.data} />}{tab === "Competition & POIs" && <CompetitionPanel project={projectQuery.data} />}{tab === "Budget & Investment" && <ProjectBudgetPanel project={projectQuery.data} activeConceptId={activeConceptId} />}{tab === "Assumptions" && <ProjectAssumptionsPanel project={projectQuery.data} />}{tab === "Fit Score" && <ProjectFitScorePanel project={projectQuery.data} activeConceptId={activeConceptId} />}{tab === "Report Preview" && <ProjectReportPanel project={projectQuery.data} activeConceptId={activeConceptId} />}{tab === "Version History" && <ProjectVersionHistoryPanel project={projectQuery.data} />}</section>;
}

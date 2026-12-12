"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ApiEmptyState, ApiErrorState, ApiLoadingSkeleton } from "./api-feedback";
import { useRecentAnalyses } from "./admin-dashboard-queries";

const toTitleCase = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());

const RecentAnalyses = () => {
  const { data, isLoading, isError, error, refetch } = useRecentAnalyses(4);

  if (isLoading) return <ApiLoadingSkeleton rows={4} />;
  if (isError) return <ApiErrorState message={error.message} onRetry={() => refetch()} />;

  const analyses = data?.data ?? [];

  return (
    <section className="overflow-hidden rounded-md border border-[#C9D7E8] bg-white shadow-[0_2px_6px_rgba(24,39,75,0.03)]">
      <header className="flex h-[54px] items-center justify-between px-5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#131B2E]">
          Recent Analyses
        </h2>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F64FF] transition hover:text-[#0B4DE2]"
        >
          View all <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
        </Link>
      </header>

      {analyses.length === 0 ? (
        <div className="px-5 pb-5"><ApiEmptyState message="No analyses yet." /></div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] table-fixed border-collapse">
          <thead className="bg-[#E7ECF4] text-left">
            <tr className="h-[46px] text-[12px] font-medium text-[#303A4C]">
              <th className="w-[32%] px-5 font-medium">User</th>
              <th className="w-[24%] px-3 font-medium">Type</th>
              <th className="w-[22%] px-3 font-medium">Fit Score</th>
              <th className="w-[22%] px-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {analyses.map((analysis) => {
              const isHighScore = (analysis.fitScore ?? 0) >= 90;
              const isCompleted = analysis.status.toLowerCase() === "completed";

              return (
                <tr key={analysis._id} className="h-[61px] border-t border-[#D8DEE8] text-[#192238]">
                  <td className="px-5 py-2">
                    <p className="max-w-[210px] truncate text-[13px] font-medium leading-4">{analysis.user?.name || "Unknown user"}</p>
                    <p className="max-w-[210px] truncate text-[10px] leading-3 text-[#5B6980]">{analysis.user?.email || analysis.address || "—"}</p>
                  </td>
                  <td className="px-3 py-2 text-[12px] text-[#3A4050]">{analysis.type}</td>
                  <td className="px-3 py-2">
                    {analysis.fitScore == null ? (
                      <span className="text-[11px] text-[#5B6980]">—</span>
                    ) : (
                      <span className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-medium leading-3 ${isHighScore ? "bg-[#EDFCF2] text-[#08A94E]" : "bg-[#EEF7FF] text-[#2858F6]"}`}>
                        {analysis.fitScore}/100
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium leading-3 ${isCompleted ? "bg-[#EDFCF2] text-[#08A94E]" : "bg-[#EEF7FF] text-[#2858F6]"}`}>
                      <span className={`h-2 w-2 rounded-full ${isCompleted ? "bg-[#08A94E]" : "bg-[#2858F6]"}`} />
                      {toTitleCase(analysis.status)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
};

export default RecentAnalyses;

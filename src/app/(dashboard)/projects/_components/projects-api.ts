"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: { total?: number; totalPages?: number };
};

type BackendAnalysis = {
  _id: string;
  status?: string;
  user?: { name?: string; email?: string; role?: string } | string | null;
  property?: {
    address?: string;
    suite_name?: string;
    state_county?: string;
    property_type?: string;
    square_footage_sf?: number;
    previous_tenant?: string;
    previous_use?: string;
  };
  lease_terms?: { asking_base_rent?: number; rent_calculation_unit?: string; lease_type?: string; tenant_improvement_level?: string; landlord_work_contribution?: number; rentable_square_footage?: number; desired_lease_term?: string; preferred_categories?: string[]; excluded_categories?: string[]; landlord_notes?: string };
  space_condition?: {
    current_condition?: string;
    ceiling_height_ft?: number;
    parking_availability?: string;
    signage_availability?: string;
    zoning_permitted_use?: string;
    existing_grease_trap?: string;
    existing_kitchen_hood?: string;
  };
  systems?: {
    plumbing?: { condition?: string; work_needed?: string[]; requires_additional_plumbing?: string };
    hvac?: { responsibility?: string; condition?: string; existing_units?: number; additional_capacity_required?: string; work_needed?: string[] };
    electrical?: { responsibility?: string; existing_service?: string; condition?: string; work_needed?: string[]; preferred_upgrade?: string };
    fire_protection?: { responsibility?: string; condition?: string; sprinkler_status?: string; work_needed?: string[] };
    gas?: { condition?: string; work_needed?: string[]; requires_natural_gas?: string };
  };
  analysis_preferences?: {
    opening_timeline?: string;
    preferred_tenant_quality?: string;
    business_categories?: string;
    ai_instructions?: string;
  };
};

export type DashboardProject = {
  id: string;
  address: string;
  location: string;
  broker: string;
  email: string;
  spaceType: string;
  squareFootage: string;
  baseRent: string;
  status: string;
  property: NonNullable<BackendAnalysis["property"]>;
  leaseTerms: NonNullable<BackendAnalysis["lease_terms"]>;
  spaceCondition: NonNullable<BackendAnalysis["space_condition"]>;
  systems: NonNullable<BackendAnalysis["systems"]>;
  preferences: NonNullable<BackendAnalysis["analysis_preferences"]>;
};

const apiBaseUrl = () =>
  (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5003/api/v1").replace(/\/$/, "");

function useAccessToken() {
  const { data: session } = useSession();
  return (session?.user as { accessToken?: string } | undefined)?.accessToken;
}

async function request<T>(path: string, token?: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...options,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers },
  });
  const payload = await response.json();
  if (!response.ok || !payload?.success) throw new Error(payload?.message || "Request failed");
  return payload;
}

const formatMoney = (value?: number) => value == null ? "—" : `$${value.toLocaleString()}`;
const toTitleCase = (value?: string) => (value || "Draft").replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());

const toDashboardProject = (analysis: BackendAnalysis): DashboardProject => {
  const user = typeof analysis.user === "object" ? analysis.user : undefined;
  const property = analysis.property || {};

  return {
    id: analysis._id,
    address: property.address || "Address unavailable",
    location: property.suite_name || property.state_county || "—",
    broker: user?.name || "Unassigned",
    email: user?.email || "—",
    spaceType: property.property_type || "—",
    squareFootage: property.square_footage_sf == null ? "—" : `${property.square_footage_sf.toLocaleString()} SF`,
    baseRent: formatMoney(analysis.lease_terms?.asking_base_rent),
    status: toTitleCase(analysis.status),
    property,
    leaseTerms: analysis.lease_terms || {},
    spaceCondition: analysis.space_condition || {},
    systems: analysis.systems || {},
    preferences: analysis.analysis_preferences || {},
  };
};

export function usePropertyAnalyses({ page, search }: { page: number; search: string }) {
  const token = useAccessToken();
  return useQuery<{ projects: DashboardProject[]; total: number; totalPages: number }>({
    queryKey: ["property-analyses", page, search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (search.trim()) params.set("search", search.trim());
      const payload = await request<ApiEnvelope<BackendAnalysis[]>>(`/property-analyses?${params.toString()}`, token);
      return {
        projects: payload.data.map(toDashboardProject),
        total: payload.meta?.total ?? payload.data.length,
        totalPages: payload.meta?.totalPages ?? 1,
      };
    },
    enabled: Boolean(token),
    placeholderData: (previousData) => previousData,
  });
}

export function usePropertyAnalysis(id: string) {
  const token = useAccessToken();
  return useQuery<DashboardProject>({
    queryKey: ["property-analysis", id],
    queryFn: async () => {
      const payload = await request<ApiEnvelope<BackendAnalysis>>(`/property-analyses/${id}`, token);
      return toDashboardProject(payload.data);
    },
    enabled: Boolean(token && id),
  });
}

export function useDeletePropertyAnalysis() {
  const token = useAccessToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(`/property-analyses/${id}`, token, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["property-analyses"] }),
  });
}

export type RenderingImage = { url: string; sourceUrl: string | null; sourceKind: string | null };

export type ConceptVisualization = {
  runId: string;
  conceptId: string | null;
  label: string | null;
  description: string | null;
  images: RenderingImage[];
  promptVersion: string | null;
  configVersion: string | null;
  completedAt: string | null;
};

export type ConceptFit = {
  subscores: Array<{ key: string; score: number | null; weight: number | null }>;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  reasons: string[];
};

export type RenderingConcept = {
  conceptId: string;
  rank: number;
  name: string | null;
  rationale: string | null;
  fitScore: number | null;
  fit?: ConceptFit | null;
  cost: { lowUsd: number | null; highUsd: number | null; baseLowUsd?: number | null; baseHighUsd?: number | null; creditsUsd: number | null; drivers: string[] } | null;
  spacePlan: { totalSqft: number | null; zones: Array<{ id: string; label: string; sqft: number; ratio: number }>; workflowNotes: string[] } | null;
  visualizations: ConceptVisualization[];
  /** Newest rendering request; `detail` is the provider's own error text. */
  rendering?: { status: string; reason: string | null; detail?: string | null } | null;
};

export type AnalysisRenderings = {
  concepts: RenderingConcept[];
  unassignedVisualizations: ConceptVisualization[];
};

export function useAnalysisRenderings(id: string) {
  const token = useAccessToken();
  return useQuery<AnalysisRenderings>({
    queryKey: ["analysis-renderings", id],
    queryFn: async () => (await request<ApiEnvelope<AnalysisRenderings>>(`/admin-dashboard/property-analyses/${id}/renderings`, token)).data,
    enabled: Boolean(token && id),
  });
}

export type GeoPoint = { lat: number; lng: number };

export type AreaDemographics = {
  totalPopulation: number | null;
  medianHouseholdIncome: number | null;
  medianAge: number | null;
  households: number | null;
};

export type MarketCompetitor = {
  id: string;
  name: string;
  type: string | null;
  location: GeoPoint | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
};

export type AnalysisMarket = {
  formattedAddress: string | null;
  location: GeoPoint | null;
  acsYear: number | null;
  tract: AreaDemographics;
  county: AreaDemographics;
  competitorCountsByRadius: Array<{ miles: number; count: number }>;
  competitors: MarketCompetitor[];
  summary: string | null;
  completedAt: string | null;
};

/** Latest AI market result of a project; null when none has been run */
export function useAnalysisMarket(id: string) {
  const token = useAccessToken();
  return useQuery<AnalysisMarket | null>({
    queryKey: ["analysis-market", id],
    queryFn: async () => (await request<ApiEnvelope<AnalysisMarket | null>>(`/admin-dashboard/property-analyses/${id}/market`, token)).data,
    enabled: Boolean(token && id),
  });
}

export type AnalysisReport = {
  runId: string;
  executiveSummary: string | null;
  market: string | null;
  fit: string | null;
  cost: string | null;
  spacePlan: string | null;
  risks: string | null;
  completedAt: string | null;
};

/** Latest AI report narrative of a project; null when none has been written */
export function useAnalysisReport(id: string) {
  const token = useAccessToken();
  return useQuery<AnalysisReport | null>({
    queryKey: ["analysis-report", id],
    queryFn: async () => (await request<ApiEnvelope<AnalysisReport | null>>(`/admin-dashboard/property-analyses/${id}/report`, token)).data,
    enabled: Boolean(token && id),
  });
}

export type AnalysisVersion = {
  runId: string;
  version: number;
  type: "concepts" | "analysis_run";
  status: "pending" | "running" | "completed" | "partial" | "failed";
  creditsCharged: number | null;
  configVersion: string | null;
  promptVersion: string | null;
  createdAt: string | null;
  completedAt: string | null;
  concepts: Array<{ conceptId: string | null; rank: number; name: string | null; rationale: string | null; fitScore: number | null }>;
  cost: { lowUsd: number | null; highUsd: number | null } | null;
};

/** The backend stops waiting for an unfinished analysis after this long and allows a new one */
const STALE_RUN_MS = 30 * 60 * 1000;

/** A full analysis that is still being worked on */
export const isRunActive = (version: AnalysisVersion) =>
  version.type === "analysis_run"
  && (version.status === "pending" || version.status === "running")
  && version.createdAt != null
  && Date.now() - new Date(version.createdAt).getTime() < STALE_RUN_MS;

/** Every AI run that ranked concepts for a project, newest first */
export function useAnalysisVersions(id: string) {
  const token = useAccessToken();
  return useQuery<AnalysisVersion[]>({
    queryKey: ["analysis-versions", id],
    queryFn: async () => (await request<ApiEnvelope<AnalysisVersion[]>>(`/admin-dashboard/property-analyses/${id}/versions`, token)).data,
    enabled: Boolean(token && id),
    refetchInterval: (query) => (query.state.data?.some(isRunActive) ? 5000 : false),
  });
}

/** Starts a new full AI analysis; it finishes in the background and shows up as a new version */
export function useRerunAnalysis(id: string) {
  const token = useAccessToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => request(`/admin-dashboard/property-analyses/${id}/rerun`, token, { method: "POST" }),
    // A rejected start is also recorded as a failed version
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["analysis-versions", id] }),
  });
}

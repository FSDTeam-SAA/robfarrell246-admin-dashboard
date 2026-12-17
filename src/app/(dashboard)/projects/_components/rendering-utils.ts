import { toast } from "sonner";
import type { RenderingConcept } from "./projects-api";

export const titleCase = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());

export const conceptName = (concept: Pick<RenderingConcept, "name" | "conceptId">) =>
  concept.name || titleCase(concept.conceptId);

/** The selected concept, else the first one with a rendering, else the top-ranked one */
export const pickActiveConcept = (concepts: RenderingConcept[], activeConceptId: string | null) =>
  concepts.find((concept) => concept.conceptId === activeConceptId)
  ?? concepts.find((concept) => concept.visualizations.length)
  ?? concepts[0];

export const formatUsd = (value: number) =>
  `$${Math.round(value).toLocaleString("en-US")}`;

/** "$185,000 – $262,000", or null when the AI cost estimate is missing */
export const costRange = (cost: RenderingConcept["cost"]) => {
  if (cost?.lowUsd == null || cost.highUsd == null) return null;
  return `${formatUsd(cost.lowUsd)} – ${formatUsd(cost.highUsd)}`;
};

export type CostLine = { low: number; mid: number; high: number };
const costLine = (low: number, high: number): CostLine => ({ low, mid: (low + high) / 2, high });

/** Gross build-out, landlord credit and net tenant cost of one AI estimate */
export const costBreakdown = (cost: RenderingConcept["cost"]) => {
  if (cost?.lowUsd == null || cost.highUsd == null) return null;
  const credits = cost.creditsUsd ?? 0;
  return {
    gross: costLine(cost.baseLowUsd ?? cost.lowUsd + credits, cost.baseHighUsd ?? cost.highUsd + credits),
    credits,
    net: costLine(cost.lowUsd, cost.highUsd),
  };
};

/** Build-out cost per square foot, from the midpoint of the AI range */
export const costPerSqft = (cost: RenderingConcept["cost"], sqft?: number | null) => {
  if (cost?.lowUsd == null || cost.highUsd == null || !sqft) return null;
  return `$${Math.round((cost.lowUsd + cost.highUsd) / 2 / sqft).toLocaleString("en-US")} / SF`;
};

export async function copyText(text: string, what = "Prompt") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    toast.error(`Could not copy ${what.toLowerCase()}`);
  }
}

export async function downloadImage(url: string, fileName: string) {
  try {
    const blob = await (await fetch(url)).blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(objectUrl);
  } catch {
    // The image host may block cross-origin downloads; open it so it can be saved manually
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

import type { DashboardProject } from "./projects-api";
import { formatUsd, titleCase } from "./rendering-utils";

/** "increase_hvac_capacity" → "Increase HVAC Capacity" */
export const humanize = (value: string) => titleCase(value).replace(/\bHvac\b/g, "HVAC");
export const sentence = (value: string) => {
  const text = value.replace("functional_additional_capacity", "functional, additional capacity needed").replaceAll("_", " ").replace(/\bhvac\b/gi, "HVAC");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const joinList = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const RENT_UNITS: Record<string, string> = {
  per_sf_year: "/SF",
  per_sf_month: "/SF/mo",
  per_month: "/mo",
  per_year: "/yr",
};

export const projectSqft = (project: DashboardProject) =>
  project.property.square_footage_sf ?? project.leaseTerms.rentable_square_footage ?? null;

/** "$44/SF NNN" */
export const askingRent = ({ baseRent, leaseTerms }: DashboardProject) => {
  if (leaseTerms.asking_base_rent == null) return "—";
  const unit = leaseTerms.rent_calculation_unit;
  const type = leaseTerms.lease_type;
  const unitLabel = unit ? RENT_UNITS[unit] ?? ` ${unit.replaceAll("_", " ")}` : "";
  const typeLabel = type ? ` ${type.length <= 3 ? type.toUpperCase() : humanize(type)}` : "";
  return `${baseRent}${unitLabel}${typeLabel}`;
};

/** Asking rent as $/SF/year, or null when it cannot be derived */
export const annualRentPsf = (project: DashboardProject) => {
  const { asking_base_rent: rent, rent_calculation_unit: unit } = project.leaseTerms;
  const sqft = projectSqft(project);
  if (rent == null) return null;
  if (!unit || unit === "per_sf_year") return rent;
  if (unit === "per_sf_month") return rent * 12;
  if (!sqft) return null;
  if (unit === "per_month") return (rent * 12) / sqft;
  if (unit === "per_year") return rent / sqft;
  return null;
};

/** Landlord contribution per square foot, "$45/SF" */
export const landlordTi = (project: DashboardProject) => {
  const contribution = project.leaseTerms.landlord_work_contribution;
  const sqft = projectSqft(project);
  if (contribution == null) return null;
  return sqft ? `${formatUsd(contribution / sqft)}/SF` : formatUsd(contribution);
};

export type SystemCard = { key: string; name: string; title: string; description: string; needsWork: boolean; ready: boolean; condition?: string; work: string[]; responsibility?: string };

const NEEDS_ATTENTION = /need|repair|replac|partial|poor|upgrade|additional|outdated/i;
const READY = /^(good|excellent|new|functional|available)$/i;

export function systemCards({ systems }: DashboardProject): SystemCard[] {
  const { electrical, plumbing, hvac, fire_protection: fire, gas } = systems;
  const card = (
    key: string,
    name: string,
    detail: string | undefined,
    system: { condition?: string; work_needed?: string[]; responsibility?: string } | undefined,
    notes: Array<string | false | null | undefined> = [],
  ): SystemCard | null => {
    const condition = system?.condition || undefined;
    const work = system?.work_needed ?? [];
    if (!condition && !detail && !work.length) return null;
    const needsWork = work.length > 0 || NEEDS_ATTENTION.test(condition ?? "");
    const description = [
      condition && `Condition: ${sentence(condition).replace(/^\w/, (c) => c.toLowerCase())}.`,
      work.length ? `Work needed: ${joinList(work.map((item) => sentence(item).replace(/^\w/, (c) => c.toLowerCase())))}.` : "No work listed.",
      ...notes,
      system?.responsibility && `Responsibility: ${system.responsibility.replaceAll("_", " ")}.`,
    ].filter(Boolean).join(" ");
    return { key, name, title: `${name}: ${humanize(detail || condition || "Work Needed")}`, description, needsWork, ready: !needsWork && READY.test(condition ?? ""), condition, work, responsibility: system?.responsibility || undefined };
  };

  return [
    card("electrical", "Electrical Service", electrical?.existing_service, electrical, [electrical?.preferred_upgrade && `Preferred upgrade: ${electrical.preferred_upgrade.replaceAll("_", " ")}.`]),
    card("plumbing", "Plumbing", undefined, plumbing, [plumbing?.requires_additional_plumbing === "yes" && "Additional plumbing required."]),
    card("hvac", "HVAC Capacity", hvac?.existing_units == null ? undefined : `${hvac.existing_units} ${hvac.existing_units === 1 ? "Unit" : "Units"}`, hvac, [hvac?.additional_capacity_required === "yes" && "Additional capacity required."]),
    card("fire", "Fire Protection", fire?.sprinkler_status, fire),
    card("gas", "Gas", undefined, gas, [gas?.requires_natural_gas === "yes" && "Natural gas required."]),
  ].filter((item): item is SystemCard => item !== null);
}

export type Insight = { title: string; text: string };

/** Strengths and risks read directly from the saved property inputs; nothing here is estimated. */
export function projectInsights(project: DashboardProject): { strengths: Insight[]; risks: Insight[] } {
  const { spaceCondition: space, leaseTerms: lease, property, systems } = project;
  const cards = systemCards(project);
  const ready = cards.filter((card) => card.ready);
  const condition = space.current_condition ?? "";
  const parking = space.parking_availability;
  const strengths: Insight[] = [];
  const risks: Insight[] = [];

  if (/second_gen|turnkey|move_in_ready/i.test(condition)) strengths.push({ title: `${humanize(condition)} Space`, text: property.previous_use ? `Previously used as ${property.previous_use.toLowerCase()}.` : "Existing improvements are in place." });
  if (ready.length) strengths.push({ title: "Building Systems in Place", text: `${joinList(ready.map((card) => card.name))} ${ready.length === 1 ? "has" : "have"} no work listed.` });
  if (lease.landlord_work_contribution) strengths.push({ title: "Landlord Contribution", text: `${formatUsd(lease.landlord_work_contribution)} toward the tenant build-out.` });
  if ((space.ceiling_height_ft ?? 0) >= 12) strengths.push({ title: "Ceiling Height", text: `${space.ceiling_height_ft} ft ceilings.` });

  if (/cold|dark|gr[ea]y|^shell$/i.test(condition)) risks.push({ title: humanize(condition), text: "The space needs a full interior build-out." });
  for (const card of cards.filter((item) => item.needsWork)) {
    const work = card.work.length ? `${joinList(card.work.map(sentence))}.` : "";
    risks.push({ title: card.name, text: [card.condition && `${sentence(card.condition)}.`, work].filter(Boolean).join(" ") });
  }
  if (systems.gas?.requires_natural_gas === "yes" && systems.gas.condition === "not_available") risks.push({ title: "Natural Gas", text: "Required, but not available at the property." });
  if (parking) {
    if (/limited|street|none|^no|unavailable/i.test(parking)) risks.push({ title: "Parking", text: `${sentence(parking)} parking.` });
    else strengths.push({ title: "Parking", text: `${sentence(parking)} parking.` });
  }
  return { strengths, risks };
}

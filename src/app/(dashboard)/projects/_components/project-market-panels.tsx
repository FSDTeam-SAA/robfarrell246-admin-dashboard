"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { ApiErrorState, ApiLoadingSkeleton } from "../../_components/api-feedback";
import { ProjectApiUnavailable } from "./project-api-unavailable";
import { titleCase } from "./rendering-utils";
import TileMap, { type MapMarker } from "./tile-map";
import { useAnalysisMarket, type AnalysisMarket, type DashboardProject, type GeoPoint, type MarketCompetitor } from "./projects-api";

const MILE = 1609.344;
export const TYPE_COLORS = ["#2861E7", "#F08A24", "#18A957", "#8B3FD9", "#0EA5B7", "#D9409A", "#7A8699"];

const formatNumber = (value: number | null, digits = 0) => (value == null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: digits }));
const formatMoney = (value: number | null) => (value == null ? "—" : `$${Math.round(value).toLocaleString("en-US")}`);
const milesLabel = (miles: number) => `${miles} Mile${miles === 1 ? "" : "s"}`;

/** Great-circle distance in miles */
const milesBetween = (a: GeoPoint, b: GeoPoint) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
};

export type Competitor = MarketCompetitor & { miles: number | null };

export const withDistance = (market: AnalysisMarket): Competitor[] =>
  market.competitors.map((competitor) => ({
    ...competitor,
    miles: market.location && competitor.location ? milesBetween(market.location, competitor.location) : competitor.distanceMeters == null ? null : competitor.distanceMeters / MILE,
  }));

const nearestOf = (competitors: Competitor[]) =>
  competitors.filter((item) => item.miles != null).sort((a, b) => (a.miles ?? 0) - (b.miles ?? 0))[0];

function useMarket(projectId: string) {
  const query = useAnalysisMarket(projectId);
  const rings = useMemo(() => query.data?.competitorCountsByRadius.map((row) => row.miles) ?? [], [query.data]);
  const [ring, setRing] = useState<number | null>(null);
  return { query, rings, ring: ring ?? rings[0] ?? 1, setRing };
}

function MarketState({ query, title }: { query: ReturnType<typeof useAnalysisMarket>; title: string }) {
  if (query.isLoading) return <div className="m-3 sm:m-4 lg:m-6"><ApiLoadingSkeleton rows={5} /></div>;
  if (query.isError) return <div className="m-3 sm:m-4 lg:m-6"><ApiErrorState message={query.error.message} onRetry={() => query.refetch()} /></div>;
  return <ProjectApiUnavailable title={title} message="No AI market analysis has been run for this project yet. Demographics and competitors appear here once the owner runs a market or full analysis." />;
}

/* ───────────────────────── Market & Demographics ───────────────────────── */

export function MarketPanel({ project }: { project: DashboardProject }) {
  const { query, rings, ring, setRing } = useMarket(project.id);
  const market = query.data;
  if (!market) return <MarketState query={query} title="Trade Area Demographics & Consumer Demand" />;

  const { tract, county } = market;
  const incomeDelta = tract.medianHouseholdIncome != null && county.medianHouseholdIncome ? ((tract.medianHouseholdIncome - county.medianHouseholdIncome) / county.medianHouseholdIncome) * 100 : null;
  const householdSize = (area: typeof tract) => (area.totalPopulation != null && area.households ? area.totalPopulation / area.households : null);
  const index = (value: number | null, baseline: number | null) => (value != null && baseline ? Math.round((value / baseline) * 100) : null);
  const indices = [
    { label: "Median Household Income", value: index(tract.medianHouseholdIncome, county.medianHouseholdIncome), detail: formatMoney(tract.medianHouseholdIncome), tone: "blue" as const },
    { label: "Median Resident Age", value: index(tract.medianAge, county.medianAge), detail: `${formatNumber(tract.medianAge, 1)} yrs`, tone: "green" as const },
    { label: "Average Household Size", value: index(householdSize(tract), householdSize(county)), detail: `${formatNumber(householdSize(tract), 2)} people`, tone: "orange" as const },
  ];
  const aboveBaseline = indices.filter((item) => item.value != null && item.value >= 100).length;
  const competitors = withDistance(market);
  const ringCount = market.competitorCountsByRadius.find((row) => row.miles === ring)?.count ?? 0;
  const nearest = nearestOf(competitors);
  const rent = project.leaseTerms.asking_base_rent;

  return (
    <section className="m-3 overflow-hidden rounded-[5px] border border-[#CBD7E6] bg-white sm:m-4 lg:m-6">
      <header className="flex flex-col gap-3 border-b border-[#DCE5EF] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-[15px] font-bold text-[#151D30]">Trade Area Demographics &amp; Consumer Demand</h2>
          <p className="mt-1 text-[11px] text-[#5D6B82]">Census tract demographics{market.acsYear ? ` (ACS ${market.acsYear})` : ""} compared with the county, plus trade-area competition from the AI market analysis.</p>
        </div>
        <RadiusToggle rings={rings} value={ring} onChange={setRing} />
      </header>

      <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Population" value={formatNumber(tract.totalPopulation)} note={`County: ${formatNumber(county.totalPopulation)}`} />
        <StatCard label="Median Household Income" value={formatMoney(tract.medianHouseholdIncome)} valueClass="text-[#2861E7]" note={incomeDelta == null ? `County: ${formatMoney(county.medianHouseholdIncome)}` : `${incomeDelta >= 0 ? "+" : ""}${incomeDelta.toFixed(1)}% vs County Median`} noteClass={incomeDelta != null && incomeDelta < 0 ? "text-[#D93A3A]" : "text-[#08A94E]"} />
        <StatCard label="Median Age" value={tract.medianAge == null ? "—" : `${formatNumber(tract.medianAge, 1)} yrs`} note={`County: ${formatNumber(county.medianAge, 1)} yrs`} />
        <StatCard label="Households" value={formatNumber(tract.households)} valueClass="text-[#08A94E]" note={householdSize(tract) == null ? "Census tract" : `${formatNumber(householdSize(tract), 2)} people per household`} noteClass="text-[#08A94E]" />
      </div>

      <section className="mx-4 rounded-[5px] border border-[#DCE5EF] bg-[#F5F8FB] p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-[13px] font-bold text-[#151D30]">Trade Area Demographic Indices (County Baseline = 100)</h3>
          <span className="text-[10px] font-medium text-[#08A94E]">{aboveBaseline} of {indices.length} Indexed At or Above County Average</span>
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          {indices.map((item) => <IndexCard key={item.label} {...item} />)}
        </div>
      </section>

      <div className="grid gap-3 p-4 lg:grid-cols-3">
        <InfoCard label={`Competitors Within ${milesLabel(ring)}:`} value={formatNumber(ringCount)} note={market.competitorCountsByRadius.map((row) => `${row.count} in ${row.miles} mi`).join(" · ")} />
        <InfoCard label="Asking Rent (This Space):" value={rent == null ? "—" : `$${rent.toLocaleString("en-US")} / SF`} note={[project.leaseTerms.lease_type?.toUpperCase(), project.leaseTerms.rent_calculation_unit && titleCase(project.leaseTerms.rent_calculation_unit)].filter(Boolean).join(" · ") || "Lease terms from the property analysis"} />
        <InfoCard label="Nearest Competitor:" value={nearest?.name ?? "—"} valueClass="text-[#2861E7]" note={nearest ? `${nearest.miles?.toFixed(2)} mi away${nearest.durationSeconds != null ? ` · ${Math.round(nearest.durationSeconds / 60)} min drive` : ""}` : "No competitor locations returned"} />
      </div>

      {market.summary && (
        <div className="mx-4 mb-4 rounded-[5px] border border-[#DCE5EF] p-3">
          <h3 className="text-[11px] font-semibold text-[#151D30]">AI Market Summary</h3>
          <p className="mt-1 text-[11px] leading-5 text-[#5D6B82]">{market.summary}</p>
        </div>
      )}
    </section>
  );
}

/* ───────────────────────── Competition & POIs ───────────────────────── */

export function CompetitionPanel({ project }: { project: DashboardProject }) {
  const { query, rings, ring, setRing } = useMarket(project.id);
  const [view, setView] = useState<"map" | "list">("map");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const market = query.data;

  const competitors = useMemo(() => (market ? withDistance(market) : []), [market]);
  const types = useMemo(() => Array.from(new Set(competitors.map((item) => item.type).filter((value): value is string => Boolean(value)))).sort(), [competitors]);
  const colorOf = (value: string | null) => (value ? TYPE_COLORS[types.indexOf(value) % TYPE_COLORS.length] : TYPE_COLORS[TYPE_COLORS.length - 1]);

  if (!market) return <MarketState query={query} title="Trade Area Competition & Synergies" />;

  const term = search.trim().toLowerCase();
  const visible = competitors
    .filter((item) => item.miles == null || item.miles <= ring)
    .filter((item) => type === "ALL" || item.type === type)
    .filter((item) => !term || item.name.toLowerCase().includes(term) || (item.type ?? "").toLowerCase().includes(term))
    .sort((a, b) => (a.miles ?? Infinity) - (b.miles ?? Infinity));
  const markers: MapMarker[] = visible
    .filter((item): item is Competitor & { location: GeoPoint } => item.location != null)
    .map((item) => ({ id: item.id, lat: item.location.lat, lng: item.location.lng, color: colorOf(item.type), label: item.name, detail: [item.type && titleCase(item.type), item.miles != null && `${item.miles.toFixed(2)} mi`].filter(Boolean).join(" · ") }));
  const nearest = nearestOf(competitors);

  return (
    <section className="m-3 overflow-hidden rounded-[5px] border border-[#CBD7E6] bg-white sm:m-4 lg:m-6">
      <header className="flex flex-col gap-3 border-b border-[#DCE5EF] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-[15px] font-bold text-[#151D30]">Trade Area Competition &amp; Synergies</h2>
          <p className="mt-1 text-[11px] text-[#5D6B82]">Spatial mapping of direct and indirect competitors found by the AI market analysis{market.formattedAddress ? ` around ${market.formattedAddress}` : ""}.</p>
        </div>
        <div className="flex w-fit rounded-[4px] border border-[#D7E0EB] p-0.5">
          {(["map", "list"] as const).map((item) => (
            <button type="button" key={item} onClick={() => setView(item)} className={`h-7 rounded-[3px] px-3 text-[10px] transition ${view === item ? "bg-[#2861E7] text-white" : "text-[#46566E] hover:text-[#2861E7]"}`}>{item === "map" ? "Interactive Map" : "List View"}</button>
          ))}
        </div>
      </header>

      <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        {market.competitorCountsByRadius.slice(0, 3).map((row, index) => (
          <StatCard key={row.miles} label={`Competitors Within ${milesLabel(row.miles)}`} value={formatNumber(row.count)} valueClass={index === 0 ? "text-[#2861E7]" : undefined} note={index === 0 ? "Direct walking-distance overlap" : `${Math.max(0, row.count - (market.competitorCountsByRadius[index - 1]?.count ?? 0))} more than the inner ring`} noteClass={index === 0 ? "text-[#08A94E]" : undefined} />
        ))}
        <StatCard label="Nearest Competitor" value={nearest ? `${nearest.miles?.toFixed(2)} mi` : "—"} valueClass="text-[#08A94E]" note={nearest?.name ?? "No competitor locations returned"} noteClass="text-[#08A94E]" />
      </div>

      <section className="mx-4 mb-4 rounded-[5px] border border-[#DCE5EF] bg-[#F5F8FB] p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <RadiusToggle rings={rings} value={ring} onChange={setRing} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block sm:w-[300px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#77849A]" />
              <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by business name or type..." aria-label="Search competitors" className="h-8 w-full rounded-[4px] border border-[#D7E0EB] bg-white pl-8 pr-2 text-[11px] text-[#27364B] outline-none focus:border-[#2861E7]" />
            </label>
            <label className="relative">
              <select value={type} onChange={(event) => setType(event.target.value)} aria-label="Filter by establishment type" className="h-8 w-full appearance-none rounded-[4px] border border-[#D7E0EB] bg-white pl-2.5 pr-7 text-[11px] text-[#27364B] outline-none sm:w-[170px]">
                <option value="ALL">All Types</option>
                {types.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#46566E]" />
            </label>
          </div>
        </div>

        {view === "map" ? (
          <>
            <div className="mt-3 h-[520px] overflow-hidden rounded-[4px] border border-[#DCE5EF]">
              {market.location ? <TileMap center={market.location} ringMiles={ring} markers={markers} /> : <p className="flex h-full items-center justify-center text-[11px] text-[#65758C]">The market analysis did not return coordinates for this property, so the map cannot be drawn. Use the list view.</p>}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-[#46566E]">
              <span>{visible.length} establishment{visible.length === 1 ? "" : "s"} within {milesLabel(ring)}</span>
              {types.map((item) => <span key={item} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(item) }} />{titleCase(item)}</span>)}
            </div>
          </>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-[4px] border border-[#DCE5EF] bg-white">
            <table className="w-full min-w-[620px] border-collapse text-left text-[11px]">
              <thead className="bg-[#E7ECF4] text-[10px] text-[#46566E]"><tr><th className="px-3 py-2 font-medium">Establishment</th><th className="px-3 py-2 font-medium">Type</th><th className="px-3 py-2 font-medium">Distance</th><th className="px-3 py-2 font-medium">Drive Time</th></tr></thead>
              <tbody>
                {visible.length ? visible.map((item) => (
                  <tr key={item.id} className="border-t border-[#EEF2F7] text-[#27364B]">
                    <td className="px-3 py-2.5 font-medium"><span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorOf(item.type) }} />{item.name}</span></td>
                    <td className="px-3 py-2.5">{item.type ? titleCase(item.type) : "—"}</td>
                    <td className="px-3 py-2.5">{item.miles == null ? "—" : `${item.miles.toFixed(2)} mi`}</td>
                    <td className="px-3 py-2.5">{item.durationSeconds == null ? "—" : `${Math.max(1, Math.round(item.durationSeconds / 60))} min`}</td>
                  </tr>
                )) : <tr><td colSpan={4} className="px-3 py-8 text-center text-[#65758C]">No establishments match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

/* ───────────────────────── Shared pieces ───────────────────────── */

function RadiusToggle({ rings, value, onChange }: { rings: number[]; value: number; onChange: (miles: number) => void }) {
  if (!rings.length) return null;
  return (
    <div className="flex w-fit items-center gap-1 rounded-[4px] border border-[#D7E0EB] bg-white p-1">
      <span className="px-1.5 text-[12px] text-[#27364B]">Radius Ring:</span>
      {rings.map((miles) => (
        <button type="button" key={miles} onClick={() => onChange(miles)} className={`h-7 rounded-[3px] px-3 text-[10px] transition ${value === miles ? "bg-[#2861E7] text-white" : "text-[#46566E] hover:text-[#2861E7]"}`}>{milesLabel(miles)}</button>
      ))}
    </div>
  );
}

function StatCard({ label, value, note, valueClass = "text-[#151D30]", noteClass = "text-[#27364B]" }: { label: string; value: string; note: string; valueClass?: string; noteClass?: string }) {
  return (
    <div className="rounded-[5px] border border-[#D7E0EB] p-3">
      <p className="text-[10px] text-[#46566E]">{label}</p>
      <p className={`mt-2 truncate text-[20px] font-bold ${valueClass}`}>{value}</p>
      <p className={`mt-3 truncate border-t border-[#E2E8F0] pt-2.5 text-[10px] font-semibold ${noteClass}`}>{note}</p>
    </div>
  );
}

const toneClasses = {
  blue: { border: "border-[#2861E7]", text: "text-[#2861E7]", bar: "bg-[#2861E7]", pill: "bg-[#EEF4FF] text-[#2861E7]" },
  green: { border: "border-[#18A957]", text: "text-[#08A94E]", bar: "bg-[#18A957]", pill: "bg-[#EDFCF2] text-[#08A94E]" },
  orange: { border: "border-[#F59E0B]", text: "text-[#E08A00]", bar: "bg-[#F59E0B]", pill: "bg-[#FFF6E5] text-[#E08A00]" },
};

function IndexCard({ label, value, detail, tone }: { label: string; value: number | null; detail: string; tone: keyof typeof toneClasses }) {
  const classes = toneClasses[tone];
  return (
    <div className={`rounded-[5px] border-2 bg-white p-3 ${classes.border}`}>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-[12px] font-bold text-[#151D30]">{label}</h4>
        <span className={`shrink-0 text-[11px] ${classes.text}`}>Index {value ?? "—"}</span>
      </div>
      <div className="mt-3 h-2.5 rounded-full bg-[#EEF2F7]"><div className={`h-full rounded-full ${classes.bar}`} style={{ width: `${Math.min(100, ((value ?? 0) / 200) * 100)}%` }} /></div>
      <div className="mt-3 flex items-center justify-between text-[10px] text-[#46566E]"><span>Trade Area Value:</span><span className={`rounded-[3px] px-1.5 py-0.5 font-semibold ${classes.pill}`}>{detail}</span></div>
    </div>
  );
}

function InfoCard({ label, value, note, valueClass = "text-[#151D30]" }: { label: string; value: string; note: string; valueClass?: string }) {
  return (
    <div className="rounded-[5px] border border-[#D7E0EB] p-3">
      <p className="text-[10px] text-[#46566E]">{label}</p>
      <p className={`mt-2 truncate text-[16px] font-bold ${valueClass}`}>{value}</p>
      <p className="mt-3 border-t border-[#E2E8F0] pt-2.5 text-[10px] text-[#5D6B82]">{note}</p>
    </div>
  );
}

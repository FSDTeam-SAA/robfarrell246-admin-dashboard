/* eslint-disable @next/next/no-img-element -- renders are Cloudinary/data URLs, and the report is cloned for printing */
import { AlertTriangle, Building2, CircleCheck, Compass, Droplets, Flame, ImageOff, MapPin, ShieldCheck, Sparkles, ThumbsUp, Wind, Zap } from "lucide-react";
import { Pill, type Tone } from "./project-data-card";
import { TYPE_COLORS, withDistance } from "./project-market-panels";
import { annualRentPsf, askingRent, humanize, landlordTi, projectSqft, sentence, systemCards, type SystemCard } from "./project-overview-insights";
import { conceptName, costBreakdown, formatUsd, titleCase, type CostLine } from "./rendering-utils";
import type { AnalysisMarket, AnalysisReport, DashboardProject, RenderingConcept } from "./projects-api";
import TileMap from "./tile-map";

/** Width of a report page in the design; the viewer scales it */
export const REPORT_WIDTH = 1592;

export type ReportData = {
  project: DashboardProject;
  concept: RenderingConcept | undefined;
  conceptCount: number;
  market: AnalysisMarket | null;
  report: AnalysisReport | null;
  version: number | null;
};

type ReportPage = { title: string; content: React.ReactNode };
type Section = { title: string; label: string; heading: string; body: React.ReactNode };

const LOGO = "/assets/images/logo.png";
const number = (value: number | null | undefined) => (value == null ? "—" : value.toLocaleString("en-US"));
const usd = (value: number | null | undefined) => (value == null ? "—" : value < 0 ? `-${formatUsd(-value)}` : formatUsd(value));
const compactUsd = (value: number) => (Math.abs(value) >= 1000 ? `$${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : formatUsd(value));
const perSqft = (value: number, sqft: number | null) => (sqft ? `$${(value / sqft).toFixed(2)}` : "—");
const date = (value: string | null | undefined) => (value ? new Date(value).toLocaleDateString("en-CA") : "—");

export function buildReportPages(data: ReportData, branded: boolean): ReportPage[] {
  const sections: Section[] = [
    { title: "Executive Summary", label: "Strategic Abstract", heading: "Executive Feasibility Summary & Investment Thesis", body: <ExecutiveSummary {...data} /> },
    { title: "Market Demographics", label: "Market Demographics", heading: "Trade Area Demographics & Competitor Density", body: <MarketSection {...data} /> },
    { title: "Competition Analysis", label: "Competition & Trade Area Analysis", heading: "Competition & Trade Area Analysis", body: <CompetitionSection {...data} /> },
    { title: "Spatial Transformation", label: "Spatial Architecture", heading: "Spatial Conversion Program & Photorealistic Concept", body: <SpatialSection {...data} /> },
    { title: "MEP Engineering", label: "MEP Engineering", heading: "Technical MEP & Infrastructure Feasibility Audit", body: <MepSection {...data} /> },
    { title: "CapEx Underwriting", label: "CapEx Underwriting", heading: "Comprehensive CapEx Budget & Tenant Investment Model", body: <CapexSection {...data} /> },
    { title: "Pro Forma Economics", label: "Pro Forma Economics", heading: "Pro Forma Lease Economics & Investment Return", body: <ProFormaSection {...data} /> },
    { title: "Delivery Roadmap", label: "Delivery Roadmap", heading: "Permitting Roadmap, Regulatory Audit & Delivery Schedule", body: <DeliverySection {...data} /> },
    { title: "Certification", label: "Certification & Signatures", heading: "Professional Audit Trail & Document Execution Sign-off", body: <CertificationSection {...data} /> },
  ];
  const total = sections.length + 1;
  return [
    { title: "Cover", content: <Cover {...data} branded={branded} total={total} /> },
    ...sections.map((section, index) => ({
      title: section.title,
      content: (
        <Sheet>
          <header className="flex h-[75px] items-center justify-between border-b-4 border-black bg-[#F1F5F9] pl-[22px] pr-3">
            <span className="flex items-center gap-3.5 text-base font-medium text-[#2563EB]">
              {branded && <span className="block h-9 w-[33px] overflow-hidden"><img src={LOGO} alt="" className="-ml-[8px] h-9 w-auto max-w-none" /></span>}
              Section {String(index + 1).padStart(2, "0")} {"//"} {section.label}
            </span>
            <PageChip>Page {index + 2} of {total}</PageChip>
          </header>
          <h2 className="mt-3.5 text-2xl font-semibold leading-7 text-[#0F172A]">{section.heading}</h2>
          {section.body}
        </Sheet>
      ),
    })),
  ];
}

/* ───────────────────────── Shared pieces ───────────────────────── */

function Sheet({ children }: { children: React.ReactNode }) {
  return <section className="rounded-[4px] border border-[#CBD5E1] bg-white p-[19px] text-[#0F172A]">{children}</section>;
}

const PageChip = ({ children }: { children: React.ReactNode }) => <span className="rounded-[3px] border border-[#E2E8F0] px-2 py-1.5 text-sm font-medium text-[#0F172A]">{children}</span>;

function Table({ title, columns, widths, children }: { title?: string; columns: string[]; widths?: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-6 border border-[#CBD5E1]">
      {title && <h3 className="px-[21px] py-[18px] text-xl font-semibold leading-6">{title}</h3>}
      <table className="w-full table-fixed border-collapse text-sm leading-[17px]">
        <thead className="bg-[#E2E8F0] text-[#334155]"><tr className="h-[54px]">{columns.map((column, index) => <th key={column} style={{ width: widths?.[index] }} className={`px-[21px] font-normal ${index === 0 ? "text-left" : "text-center"}`}>{column}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Row({ cells, height = 54, className = "" }: { cells: React.ReactNode[]; height?: number; className?: string }) {
  return <tr style={{ height }} className={`border-t border-[#CBD5E1] ${className}`}>{cells.map((cell, index) => <td key={index} className={`px-[21px] py-2 ${index === 0 ? "text-left font-medium" : "text-center"}`}>{cell}</td>)}</tr>;
}

const EmptyRow = ({ span, children }: { span: number; children: React.ReactNode }) => <tr className="border-t border-[#CBD5E1]"><td colSpan={span} className="px-5 py-10 text-center text-base text-[#475569]">{children}</td></tr>;

function Kpi({ label, value, note, color = "text-[#0F172A]", noteColor = "text-[#475569]", active = false }: { label: string; value: string; note?: string; color?: string; noteColor?: string; active?: boolean }) {
  return (
    <div className={`flex min-h-[98px] flex-col items-center justify-center rounded-[6px] border px-3 py-3 text-center ${active ? "border-[#2563EB] bg-[#EFF6FF]" : "border-transparent bg-[#F1F5F9]"}`}>
      <span className="text-sm text-[#475569]">{label}</span>
      <b className={`mt-1 text-xl font-semibold leading-6 ${color}`}>{value}</b>
      {note && <span className={`mt-1.5 text-sm ${noteColor}`}>{note}</span>}
    </div>
  );
}

function Note({ icon, title, children, blue = false }: { icon: React.ReactNode; title: string; children: React.ReactNode; blue?: boolean }) {
  return (
    <article className="mt-3 flex items-start gap-2 rounded-[6px] bg-[#F1F5F9] p-3 [&>svg]:h-10 [&>svg]:w-10 [&>svg]:shrink-0">
      {icon}
      <div><h3 className={`text-xl font-semibold leading-6 ${blue ? "text-[#2563EB]" : ""}`}>{title}</h3><p className="mt-1.5 text-sm leading-[17px] text-[#475569]">{children}</p></div>
    </article>
  );
}

const Narrative = ({ text }: { text: string | null | undefined }) => (text ? <p className="mt-3 whitespace-pre-line text-xl leading-6 text-[#1E293B]">{text}</p> : null);

/* ───────────────────────── Pages ───────────────────────── */

function Cover({ project, concept, conceptCount, report, version, branded, total }: ReportData & { branded: boolean; total: number }) {
  const sqft = projectSqft(project);
  const cost = concept && costBreakdown(concept.cost);
  const hero = concept?.visualizations[0]?.images[0]?.url;
  const reference = project.id.slice(-8).toUpperCase();
  const name = project.location !== "—" ? project.location : project.address;
  const region = (project.property.state_county ?? "").split("/").map((part) => part.trim()).filter(Boolean).reverse();

  return (
    <Sheet>
      <header className="grid h-[125px] grid-cols-[1fr_auto_1fr] items-center border-b-4 border-black bg-[#F1F5F9] px-3">
        <span className="text-base font-semibold uppercase text-[#2563EB]">Commercial Real Estate Intelligence</span>
        {branded ? <img src={LOGO} alt="Vision Before Lease" className="h-[88px] w-auto" /> : <span />}
        <span className="justify-self-end"><PageChip>REF: {reference}{version != null && ` • V${version}.0`}</PageChip></span>
      </header>
      <div className="mt-3 flex items-start justify-between gap-6">
        <div>
          <span className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[#F0FDF4] px-4 text-sm font-medium text-[#16A34A]"><Sparkles className="h-6 w-6" strokeWidth={1.5} />AI Evaluated Tenant Opportunities ({conceptCount} Concept{conceptCount === 1 ? "" : "s"} Ranked)</span>
          <h1 className="mt-3 text-2xl font-semibold leading-7">{name}</h1>
          <p className="mt-3 flex items-center gap-2 text-xl leading-6"><MapPin className="h-5 w-5 text-[#2563EB]" strokeWidth={1.5} />{[project.address, ...region].join(", ")}</p>
        </div>
        <div className="max-w-[420px] text-right"><p className="text-sm text-[#475569]">Property Owner / Broker</p><p className="mt-1 text-2xl font-semibold">{project.broker}</p></div>
      </div>

      <div className="relative mt-6 h-[568px] overflow-hidden rounded-[4px] bg-[#334155]">
        {hero ? <img src={hero} alt={concept ? `AI rendering of ${conceptName(concept)}` : ""} className="absolute inset-0 h-full w-full object-cover" /> : <span className="absolute inset-0 flex items-center justify-center gap-3 text-xl text-white"><ImageOff className="h-7 w-7" strokeWidth={1.5} />No AI rendering for this concept yet</span>}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 bg-gradient-to-t from-black/85 to-transparent p-4 pt-24 text-white">
          <div><p className="text-base font-medium">Target Tenant Archetype Recommendation</p><p className="mt-3 text-2xl font-semibold leading-7">{concept ? conceptName(concept) : "No AI concept generated yet"}</p><p className="mt-3 text-xl leading-6">{[sqft != null && `${number(sqft)} RSF`, humanize(project.spaceType)].filter(Boolean).join(" • ")}</p></div>
          <div className="shrink-0 pr-1"><p className="text-base font-medium">Composite Feasibility</p><p className="mt-3 text-2xl font-semibold text-[#4ADE80]">{concept?.fitScore == null ? "—" : `${concept.fitScore}/100`}</p></div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-3">
        <Kpi label="Total Fit Index" value={concept?.fitScore == null ? "—" : `${concept.fitScore} / 100`} color="text-[#16A34A]" note={concept ? `#${concept.rank} Ranked Match` : undefined} />
        <Kpi label="Gross Construction CapEx" value={cost ? compactUsd(cost.gross.mid) : "—"} note={cost ? `${perSqft(cost.gross.mid, sqft)} / RSF Basis` : undefined} />
        <Kpi label="Landlord Offset" value={cost ? `-${compactUsd(cost.credits)}` : "—"} color="text-[#2563EB]" note={landlordTi(project) ? `${landlordTi(project)} contribution` : undefined} noteColor="text-[#16A34A]" />
        <Kpi label="Net Tenant Outlay" value={cost ? compactUsd(cost.net.mid) : "—"} note={cost ? `${compactUsd(cost.net.low)} – ${compactUsd(cost.net.high)}` : undefined} />
      </div>

      <footer className="mt-6 flex justify-between gap-6 text-xl leading-8">
        <div><p className="font-semibold">PREPARED FOR: {project.broker}</p><p>Primary Asset Class: {humanize(project.spaceType)}</p></div>
        <div className="text-right"><p>Published: {date(report?.completedAt)} • Document ID: {reference}</p><p className="font-semibold text-[#2563EB]">PAGE 1 OF {total} • CONFIDENTIAL</p></div>
      </footer>
    </Sheet>
  );
}

function ExecutiveSummary({ project, concept, report }: ReportData) {
  const highlights = [...(concept?.fit?.strengths ?? []), ...(concept?.fit?.reasons ?? [])].slice(0, 3);
  const systems = systemCards(project).filter((card) => card.needsWork);
  const risks: Array<{ type: string; tone: Tone; text: string }> = [
    ...(concept?.fit?.risks ?? []).map((text) => ({ type: "Risk", tone: "amber" as const, text })),
    ...(concept?.fit?.weaknesses ?? []).map((text) => ({ type: "Weakness", tone: "blue" as const, text })),
  ];
  return (
    <>
      <p className="mt-3 text-xl leading-6 text-[#1E293B]">{report?.executiveSummary || concept?.rationale || "No executive summary has been generated for this project yet."}</p>
      {report?.fit && <p className="mt-6 text-xl leading-6 text-[#1E293B]">{report.fit}</p>}
      {highlights.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-6">
          {highlights.map((text, index) => (
            <article key={text} className="rounded-[6px] border border-[#CBD5E1] bg-[#F1F5F9] p-4">
              <span className="inline-flex h-14 w-14 items-center justify-center bg-[#F0FDF4] text-[#16A34A]"><ThumbsUp className="h-6 w-6" strokeWidth={1.5} /></span>
              <h3 className="mt-4 text-xl font-semibold leading-6">Key Strength {index + 1}</h3>
              <p className="mt-3 text-sm leading-[17px] text-[#475569]">{text}</p>
            </article>
          ))}
        </div>
      )}
      <Table title="Risk Assessment & Engineering Mitigation Matrix" columns={["Key Identified Risk", "Type", "Feasibility Evaluation", "Mitigation Strategy"]} widths={["22%", "18%", "32%", "28%"]}>
        {risks.map((risk, index) => <Row key={`${risk.type}-${index}`} height={71} cells={["AI fit analysis", <Pill key="type" tone={risk.tone}>{risk.type}</Pill>, risk.text, "—"]} />)}
        {systems.map((card) => <Row key={card.key} height={71} cells={[card.name, <Pill key="type" tone="slate">Building system</Pill>, card.condition ? sentence(card.condition) : "Work needed", card.work.length ? card.work.map(sentence).join(", ") : "—"]} />)}
        {!risks.length && !systems.length && <EmptyRow span={4}>No risks have been identified yet.</EmptyRow>}
      </Table>
      <Narrative text={report?.risks} />
    </>
  );
}

function MarketSection({ project, market, report }: ReportData) {
  if (!market) return <Narrative text="No AI market analysis has been run for this project yet." />;
  const { tract, county } = market;
  const versus = (value: number | null, base: number | null, judged = false) => {
    if (value == null || !base) return "—";
    const delta = ((value - base) / base) * 100;
    return <span className={!judged ? "text-[#2563EB]" : delta >= 0 ? "text-[#16A34A]" : "text-[#DC2626]"}>{delta >= 0 ? "+" : ""}{delta.toFixed(1)}% vs County</span>;
  };
  const size = (area: typeof tract) => (area.totalPopulation != null && area.households ? area.totalPopulation / area.households : null);
  return (
    <>
      <p className="mt-3 text-xl leading-6 text-[#1E293B]">{report?.market || `US Census ACS${market.acsYear ? ` ${market.acsYear}` : ""} estimates for the surrounding tract and county.`}</p>
      <Table columns={["Demographic Indicator", "Census Tract", "County", "Benchmark Status"]}>
        <Row cells={["Total Resident Population", number(tract.totalPopulation), number(county.totalPopulation), "—"]} />
        <Row cells={["Households", number(tract.households), number(county.households), "—"]} />
        <Row cells={["Median Household Income", usd(tract.medianHouseholdIncome), usd(county.medianHouseholdIncome), versus(tract.medianHouseholdIncome, county.medianHouseholdIncome, true)]} />
        <Row cells={["Average Household Size", size(tract)?.toFixed(2) ?? "—", size(county)?.toFixed(2) ?? "—", versus(size(tract), size(county))]} />
        <Row cells={["Median Age", tract.medianAge == null ? "—" : `${tract.medianAge} Yrs`, county.medianAge == null ? "—" : `${county.medianAge} Yrs`, versus(tract.medianAge, county.medianAge)]} />
      </Table>
      <div className="px-5 pt-8">
        <div className="flex items-center justify-between rounded-[6px] bg-[#F1F5F9] px-3 py-3"><h3 className="text-base font-semibold">Competitor Density by Radius</h3><span className="text-sm text-[#2563EB]">AI Market Analysis</span></div>
        {market.competitorCountsByRadius.length > 0 && (
          <div className="mt-3 grid auto-cols-fr grid-flow-col gap-3">
            {market.competitorCountsByRadius.map((ring, index) => <Kpi key={ring.miles} active={index === 0} label={`Within ${ring.miles} mi`} value={number(ring.count)} color={index === 0 ? "text-[#2563EB]" : undefined} note={`Operator${ring.count === 1 ? "" : "s"} found`} />)}
          </div>
        )}
        <div className="mt-3 flex justify-between border-t border-[#CBD5E1] py-3 text-sm text-[#475569]"><span>Timeline to Opening: <b className="font-semibold">{project.preferences.opening_timeline ? humanize(project.preferences.opening_timeline) : "—"}</b></span><span>Report Status: <b className="font-semibold">{project.status}</b></span></div>
      </div>
      {market.summary && <Note icon={<Compass strokeWidth={1.75} />} title="Trade Area Summary">{market.summary}</Note>}
    </>
  );
}

function CompetitionSection({ market }: ReportData) {
  if (!market) return <Narrative text="No AI market analysis has been run for this project yet." />;
  const competitors = withDistance(market).sort((a, b) => (a.miles ?? Infinity) - (b.miles ?? Infinity));
  const types = Array.from(new Set(competitors.map((item) => item.type)));
  const color = (type: string | null) => TYPE_COLORS[types.indexOf(type) % TYPE_COLORS.length];
  const rings = market.competitorCountsByRadius.map((row) => row.miles);
  const ring = rings.find((miles) => miles >= 1) ?? rings[rings.length - 1] ?? 1;
  const markers = competitors.flatMap((item) => (item.location ? [{ id: item.id, ...item.location, color: color(item.type), label: item.name, detail: item.type ? titleCase(item.type) : undefined }] : []));
  const nearest = competitors.find((item) => item.miles != null);
  return (
    <>
      <div className="mt-6 rounded-[3px] border border-[#CBD5E1] p-5">
        <div className="flex items-center justify-between gap-6"><h3 className="text-2xl font-semibold leading-7">Exhibit 3A: Spatial Competition Cartogram &amp; Primary Trade Ring</h3><span className="text-sm text-[#475569]">{ring} Mile Trade Perimeter</span></div>
        <div className="mt-3 h-[646px] overflow-hidden rounded-[6px]">
          {market.location ? <TileMap center={market.location} ringMiles={ring} markers={markers} /> : <p className="flex h-full items-center justify-center bg-[#F1F5F9] text-base text-[#475569]">The market analysis returned no coordinates for this property.</p>}
        </div>
        <p className="mt-6 px-3 text-sm text-[#475569]">{market.formattedAddress ?? "Subject property"} with operators found by the market analysis.</p>
      </div>
      <Table title="Exhibit 3B: Key Trade Area Operators & Competitive Proximity" columns={["Operator Name", "Classification", "Distance", "Drive Time"]}>
        {competitors.slice(0, 10).map((item) => <Row key={item.id} height={56} cells={[item.name, item.type ? titleCase(item.type) : "—", item.miles == null ? "—" : `${item.miles.toFixed(2)} mi`, item.durationSeconds == null ? "—" : `${Math.max(1, Math.round(item.durationSeconds / 60))} min`]} />)}
        {!competitors.length && <EmptyRow span={4}>No operators were returned.</EmptyRow>}
      </Table>
      <Note blue icon={<Sparkles className="!h-6 !w-6 text-[#2563EB]" strokeWidth={1.5} />} title="Trade Area Competition Assessment">
        {competitors.length} operator{competitors.length === 1 ? "" : "s"} located{nearest ? `; the nearest is ${nearest.name}, ${nearest.miles?.toFixed(2)} mi from the property` : ""}. {market.competitorCountsByRadius.map((row) => `${row.count} within ${row.miles} mi`).join(", ")}.
      </Note>
    </>
  );
}

function SpatialSection({ concept, report }: ReportData) {
  const visualization = concept?.visualizations[0];
  const image = visualization?.images[0];
  const zones = concept?.spacePlan?.zones ?? [];
  const notes = concept?.spacePlan?.workflowNotes ?? [];
  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-5 rounded-[3px] border border-[#CBD5E1] p-[19px]">
        <Exhibit title="Exhibit 4A: Existing Raw Shell Condition" tag={image?.sourceKind ? titleCase(image.sourceKind) : "Field Photo"} url={image?.sourceUrl} empty="No photo of the existing space was provided" caption="Space as photographed before conversion." />
        <Exhibit blue title="Exhibit 4B: AI Architectural Spatial Concept" tag="Photorealistic Model" url={image?.url} empty="No AI rendering for this concept yet" caption={visualization?.description ?? (concept ? conceptName(concept) : "")} />
      </div>
      <Table title="Space Programming Allocation" columns={["Functional Zone", "Square Footage", "% of Gross"]}>
        {zones.map((zone) => <Row key={zone.id} cells={[zone.label, `${number(Math.round(zone.sqft))} SF`, `${(zone.ratio * 100).toFixed(1)}%`]} />)}
        {!zones.length && <EmptyRow span={3}>No AI space plan has been run for this concept yet.</EmptyRow>}
      </Table>
      <Narrative text={report?.spacePlan} />
      {notes.length > 0 && <Note icon={<Compass strokeWidth={1.75} />} title="Workflow Notes">{notes.join(" ")}</Note>}
    </>
  );
}

function Exhibit({ title, tag, url, empty, caption, blue = false }: { title: string; tag: string; url: string | null | undefined; empty: string; caption: string; blue?: boolean }) {
  const color = blue ? "text-[#2563EB]" : "text-[#475569]";
  return (
    <article className="rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] p-4">
      <div className="flex items-center justify-between gap-4"><h3 className={`truncate text-2xl font-semibold leading-8 ${blue ? "text-[#2563EB]" : ""}`}>{title}</h3><span className={`shrink-0 text-sm ${color}`}>{tag}</span></div>
      <div className="mt-3 h-[330px] overflow-hidden rounded-[8px] bg-[#E2E8F0]">{url ? <img src={url} alt={title} className="h-full w-full object-cover" /> : <p className="flex h-full items-center justify-center text-base text-[#475569]">{empty}</p>}</div>
      <p className={`px-3 pb-2 pt-7 text-sm leading-[17px] ${color}`}>{caption}</p>
    </article>
  );
}

const systemIcons: Record<string, { icon: React.ReactNode; className: string }> = {
  plumbing: { icon: <Droplets />, className: "bg-[#E0F2FE] text-[#0EA5E9]" },
  hvac: { icon: <Wind />, className: "bg-[#FFEDD5] text-[#EA580C]" },
  electrical: { icon: <Zap />, className: "bg-[#E0E7FF] text-[#2563EB]" },
  fire: { icon: <ShieldCheck />, className: "bg-[#DCFCE7] text-[#16A34A]" },
  gas: { icon: <Flame />, className: "bg-[#FEF3C7] text-[#D97706]" },
};
const reuse = (card: SystemCard): { tone: Tone; label: string } =>
  card.needsWork ? { tone: "cyan", label: "MODIFY / UPGRADE" } : card.ready ? { tone: "green", label: "REUSE (Existing Reusable)" } : { tone: "slate", label: "NOT CLASSIFIED" };

function MepSection({ project, market, concept }: ReportData) {
  const cards = systemCards(project);
  const external = [market && `US Census ACS${market.acsYear ? ` ${market.acsYear}` : ""} demographics`, market && "Places search for nearby operators"].filter((item): item is string => Boolean(item));
  const modeled = [...(concept?.cost?.drivers ?? []), ...(concept?.fit ? ["Fit score weights applied by the AI fit model."] : [])];
  return (
    <>
      {cards.length ? (
        <div className="mt-6 grid grid-cols-3 gap-5">
          {cards.map((card) => {
            const icon = systemIcons[card.key];
            const state = reuse(card);
            return (
              <article key={card.key} className="rounded-[4px] border border-[#E2E8F0] bg-[#F1F5F9] p-5 text-base leading-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><span className={`inline-flex h-10 w-10 items-center justify-center rounded-[4px] [&>svg]:h-6 [&>svg]:w-6 [&>svg]:stroke-[1.5] ${icon.className}`}>{icon.icon}</span><div><h3 className="text-lg font-medium leading-5">{card.name}</h3><p className="text-sm text-[#475569]">{card.responsibility ? `${humanize(card.responsibility)} Scope` : "Scope not set"}</p></div></div>
                  <span className="text-xs"><Pill tone={state.tone}>{state.label}</Pill></span>
                </div>
                <dl className="mt-5 space-y-2 text-[#475569]">
                  <Detail label="Condition" value={card.condition ? sentence(card.condition) : "—"} />
                  <Detail label="Existing" value={card.title.slice(card.name.length + 2)} />
                  <Detail label="Work needed" value={card.work.length ? card.work.map(sentence).join(", ") : "None listed"} />
                </dl>
              </article>
            );
          })}
        </div>
      ) : <Narrative text="No building-system details were entered for this property." />}
      <section className="mt-6 rounded-[6px] bg-[#F1F5F9] p-5">
        <div className="flex justify-between"><h3 className="text-xl font-semibold leading-6">Utilities &amp; Infrastructure Assumptions &amp; Source Attribution</h3></div>
        <div className="mt-5 grid grid-cols-3 gap-5">
          <Sources icon={<CircleCheck />} color="text-[#16A34A]" title="1. User-Provided Inputs" items={cards.map((card) => `${card.name}: ${card.condition ? sentence(card.condition) : "—"}`)} />
          <Sources icon={<Building2 />} color="text-[#2563EB]" title="2. Third-Party Data" items={external} />
          <Sources icon={<AlertTriangle />} color="text-[#F59E0B]" title="3. Modeled Assumptions" items={modeled} />
        </div>
        <p className="mt-5 flex items-center gap-2 rounded-[6px] border border-[#FCD34D] bg-[#FFFBEB] p-4 text-base font-medium text-[#D97706]"><AlertTriangle className="h-5 w-5" strokeWidth={1.5} />Infrastructure conditions and costs are conceptual feasibility estimates and have not been independently inspected or verified.</p>
      </section>
    </>
  );
}

const Detail = ({ label, value }: { label: string; value: string }) => <div className="flex gap-1.5"><dt className="shrink-0 font-medium text-[#0F172A]">{label}:</dt><dd>{value}</dd></div>;

function Sources({ icon, color, title, items }: { icon: React.ReactNode; color: string; title: string; items: string[] }) {
  return <article className="rounded-[4px] bg-[#F8FAFC] p-5"><h4 className={`flex items-center gap-2 text-lg font-medium leading-5 [&>svg]:h-5 [&>svg]:w-5 [&>svg]:stroke-[1.5] ${color}`}>{icon}{title}</h4><ul className="mt-4 space-y-2 text-sm leading-[17px] text-[#475569]">{items.length ? items.map((item) => <li key={item} className="flex gap-1.5"><span>—</span>{item}</li>) : <li>None used yet</li>}</ul></article>;
}

function CapexSection({ project, concept, report }: ReportData) {
  const sqft = projectSqft(project);
  const cost = concept && costBreakdown(concept.cost);
  const line = (name: string, basis: string, tone: Tone, state: string, value: CostLine, className = "") => (
    <Row height={80} className={className} cells={[<span key="name" className="text-base">{name}</span>, <Pill key="state" tone={tone}>{state}</Pill>, basis, usd(value.low), <b key="mid" className="font-semibold">{usd(value.mid)}</b>, usd(value.high), value.mid < 0 ? `-${perSqft(-value.mid, sqft)}` : perSqft(value.mid, sqft)]} />
  );
  return (
    <>
      <Narrative text={report?.cost} />
      <Table columns={["Cost Trade & Scope", "Budget State", "Source / Basis", "Low", "Expected", "High", "Cost / RSF"]} widths={["23%", "16%", "21%", "10%", "10%", "10%", "10%"]}>
        {cost ? (
          <>
            {line("Gross Build-Out", "AI cost model for this concept and condition", "blue", "ESTIMATED", cost.gross)}
            {line("Landlord Credits", "Landlord work contribution", "green", "CREDIT", { low: -cost.credits, mid: -cost.credits, high: -cost.credits })}
            {line("NET TENANT CAPEX", "After landlord credits", "slate", "TOTAL", cost.net, "bg-[#F8FAFC]")}
          </>
        ) : <EmptyRow span={7}>No AI cost estimate has been run for this concept yet.</EmptyRow>}
      </Table>
      {concept?.cost?.drivers.length ? <section className="mt-6 rounded-[6px] bg-[#F1F5F9] p-5"><h3 className="text-xl font-semibold leading-6">Cost Drivers</h3><ul className="mt-3 space-y-2 text-base leading-5 text-[#475569]">{concept.cost.drivers.map((driver) => <li key={driver} className="flex gap-2"><span>—</span>{driver}</li>)}</ul></section> : null}
      {cost && (
        <section className="mt-6 rounded-[6px] bg-[#CBD5E1] p-5">
          <h3 className="text-xl font-semibold leading-6">Capital Stack &amp; Tenant Equity Outlay Reconciliation</h3>
          <div className="mt-5 grid grid-cols-3 gap-5">
            <Stack label="Gross Project Cost" value={usd(cost.gross.mid)} note="Midpoint of the AI range" />
            <Stack label="Landlord Credits & Allowance" value={usd(-cost.credits)} note={landlordTi(project) ? `${landlordTi(project)} landlord contribution` : "Credited by the cost model"} />
            <Stack label="Net Tenant Out-of-Pocket Outlay" value={usd(cost.net.mid)} note={`${perSqft(cost.net.mid, sqft)} / RSF Net Equity`} />
          </div>
        </section>
      )}
    </>
  );
}

const Stack = ({ label, value, note }: { label: string; value: string; note: string }) => <div className="rounded-[3px] bg-[#F8FAFC] p-5"><p className="text-base text-[#475569]">{label}</p><p className="mt-2 text-xl font-semibold leading-6">{value}</p><p className="mt-2 text-sm text-[#475569]">{note}</p></div>;

function ProFormaSection({ project }: ReportData) {
  const sqft = projectSqft(project);
  const psf = annualRentPsf(project);
  const annual = psf != null && sqft ? psf * sqft : null;
  const contribution = project.leaseTerms.landlord_work_contribution;
  const years = ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5"];
  const missing = years.map(() => "—");
  return (
    <>
      <p className="mt-3 text-base leading-6 text-[#475569]">Rent figures come from the saved lease terms. Sales and operating costs are not modeled by the AI service yet, so income cannot be projected.</p>
      <div className="mt-5 grid grid-cols-4 gap-3">
        <Kpi label="Asking Rent" value={askingRent(project)} note={psf == null ? undefined : `$${psf.toFixed(2)} / SF / yr`} noteColor="text-[#16A34A]" />
        <Kpi label="Annual Base Rent" value={usd(annual)} note={annual == null ? undefined : `${usd(annual / 12)} / mo`} />
        <Kpi label="Projected Annual Sales" value="—" color="text-[#2563EB]" note="Not modeled" />
        <Kpi label="Landlord Contribution" value={usd(contribution)} color="text-[#16A34A]" note={landlordTi(project) ?? undefined} />
      </div>
      <Table columns={["Financial Metric", ...years, "Cost / RSF"]} widths={["28%"]}>
        <Row height={62} cells={["Gross Sales", ...missing, "—"]} />
        <Row height={62} cells={["Cost of Goods Sold", ...missing, "—"]} />
        <Row height={62} cells={["Labor & Payroll", ...missing, "—"]} />
        <Row height={62} cells={["Base Rent (no escalation)", ...years.map((year) => annual == null ? "—" : <Pill key={year} tone="blue">({usd(annual)})</Pill>), psf == null ? "—" : `$${psf.toFixed(2)}`]} />
        <Row height={62} className="bg-[#F0FDF4]" cells={["Net Operating Income (EBITDA)", ...missing, "—"]} />
      </Table>
    </>
  );
}

function DeliverySection({ project }: ReportData) {
  const { spaceCondition: space, preferences, leaseTerms: lease } = project;
  const cards = systemCards(project);
  const facts = [
    { title: "Zoning & Land Use", text: space.zoning_permitted_use ? `Permitted use: ${humanize(space.zoning_permitted_use)}.` : "No zoning information was entered." },
    { title: "Signage & Parking", text: `Signage: ${space.signage_availability ? humanize(space.signage_availability) : "—"}. Parking: ${space.parking_availability ? humanize(space.parking_availability) : "—"}.` },
    { title: "Lease Delivery", text: `Desired term: ${lease.desired_lease_term ? humanize(lease.desired_lease_term) : "—"}. Improvement level: ${lease.tenant_improvement_level ? humanize(lease.tenant_improvement_level) : "—"}.` },
  ];
  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-6">{facts.map((fact) => <article key={fact.title} className="rounded-[6px] bg-[#F1F5F9] p-6"><h3 className="text-xl font-semibold leading-6">{fact.title}</h3><p className="mt-2 text-sm leading-[17px] text-[#475569]">{fact.text}</p></article>)}</div>
      <section className="mt-6 border border-[#CBD5E1] p-6">
        <div className="flex justify-between gap-6"><h3 className="text-xl font-semibold leading-6">Delivery Readiness by Building System</h3><span className="text-base text-[#475569]">Target opening: <b className="font-semibold text-[#0F172A]">{preferences.opening_timeline ? humanize(preferences.opening_timeline) : "—"}</b></span></div>
        {cards.length ? cards.map((card) => (
          <article key={card.key} className="mt-6 rounded-[6px] border-2 border-[#E2E8F0] p-4">
            <div className="flex items-center justify-between gap-4 text-xs"><span className="flex items-center gap-2"><Pill tone={card.ready ? "green" : "blue"}>{card.responsibility ? humanize(card.responsibility) : "Scope not set"}</Pill><b className="text-base font-semibold">{card.name}: {card.work.length ? card.work.map(sentence).join(", ") : "No work listed"}</b></span><Pill tone={card.ready ? "green" : card.needsWork ? "amber" : "slate"}>{card.ready ? "Ready" : card.needsWork ? "Work Needed" : "Not Classified"}</Pill></div>
            <span className={`mt-4 block h-4 rounded-full ${card.ready ? "bg-[#16A34A]" : card.needsWork ? "bg-[#FEF3C7]" : "bg-[#E2E8F0]"}`} />
          </article>
        )) : <p className="mt-6 text-base text-[#475569]">No building-system details were entered for this property.</p>}
        <p className="mt-6 text-sm text-[#475569]">Permit durations and a week-by-week construction schedule are not produced by the AI service yet.</p>
      </section>
    </>
  );
}

function CertificationSection({ project, market, concept, report, version }: ReportData) {
  const sources = [
    ["Property Inputs", `Entered by ${project.broker}`],
    ["Demographics", market ? `US Census ACS${market.acsYear ? ` ${market.acsYear}` : ""}` : "Not run"],
    ["Competition", market ? "Places search from the AI market analysis" : "Not run"],
    ["Construction Cost", concept?.cost ? "AI cost model estimate" : "Not run"],
  ];
  const signatories = [["Property Owner / Broker", project.broker], ["Reviewer", "Name and title"], ["Principal / Tenant Signatory", "Authorized leasing representative"]];
  return (
    <>
      <section className="mt-6 rounded-[6px] bg-[#F1F5F9] p-6"><h3 className="text-xl font-semibold leading-6">Data Integration Audit Trail:</h3><ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 text-sm text-[#475569]">{sources.map(([label, value]) => <li key={label}><b className="font-semibold text-[#0F172A]">• {label}:</b> {value}</li>)}</ul></section>
      <section className="mt-6 rounded-[6px] bg-[#F1F5F9] p-6"><h3 className="text-xl font-semibold leading-6">Confidential Commercial Real Estate Memorandum Disclaimer:</h3><p className="mt-4 text-base leading-5 text-[#475569]">This spatial feasibility study, AI concept rendering, and capital expenditure model are generated for underwriting, spatial planning, and marketing purposes only. Final construction pricing is subject to competitive contractor bidding and formal stamped engineering construction documents. Vision Before Lease does not warrant future tenant gross sales, which depend on operator execution, general economic conditions, and business performance.</p></section>
      <section className="mt-6 border-t border-[#CBD5E1] pt-3"><h3 className="text-xl font-semibold leading-6">Executive Sign-off &amp; Committee Acceptance</h3>
        <div className="mt-24 grid grid-cols-3 gap-24">{signatories.map(([role, name]) => <div key={role} className="border-t border-[#94A3B8] pt-3"><p className="text-xl font-semibold leading-6">{role}</p><p className="mt-2 text-xl italic leading-6">{name}</p><p className="mt-3 text-sm text-[#475569]">Date: _______________</p></div>)}</div>
      </section>
      <footer className="mt-12 grid grid-cols-3 border-t border-[#CBD5E1] pb-3 pt-12 text-base text-[#475569]"><span>CONFIDENTIAL MEMORANDUM • ALL RIGHTS RESERVED</span><span className="text-center">DOCUMENT ID: {project.id.slice(-8).toUpperCase()}{version != null && ` • V${version}.0`}{report?.completedAt && ` • ${date(report.completedAt)}`}</span><span className="text-right">END OF DOSSIER</span></footer>
    </>
  );
}

import { ProjectApiUnavailable } from "../../projects/_components/project-api-unavailable";

export function BusinessMarketPanel() { return <ProjectApiUnavailable title="Trade Area Demographics & Consumer Demand" message="This business view is not linked to a property analysis, so no market data can be loaded for it." />; }
export function BusinessCompetitionPanel() { return <ProjectApiUnavailable title="Trade Area Competition & Synergies" message="This business view is not linked to a property analysis, so no competition data can be loaded for it." />; }

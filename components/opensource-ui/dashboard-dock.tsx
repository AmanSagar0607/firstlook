import { ArrowLeft, ChartLine, Network, Table2 } from "lucide-react";

// Adapted from the Opensource UI App Dock pattern. See the adjacent MIT license.
const shortcuts = [
  { id: "service-map", label: "Map", icon: Network },
  { id: "performance-trends", label: "Trends", icon: ChartLine },
  { id: "service-performance", label: "Services", icon: Table2 },
] as const;

export function DashboardDock({ canGoBack, onBack }: { canGoBack: boolean; onBack: () => void }) {
  return <nav className="dashboard-dock" aria-label="Dashboard shortcuts">
    <button type="button" disabled={!canGoBack} onClick={onBack} aria-label="Back to all services">
      <ArrowLeft size={17} aria-hidden="true"/> Back
    </button>
    {shortcuts.map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`}>
      <Icon size={17} aria-hidden="true"/>{label}
    </a>)}
  </nav>;
}

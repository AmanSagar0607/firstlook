"use client";

import { Activity, ArrowUpRight, Circle, Network } from "lucide-react";
import type { DashboardResponse } from "../lib/dashboard";

type ServiceSummary = DashboardResponse["byService"][number];
type Props = {
  data: DashboardResponse;
  labels: Record<string, string>;
  selected: string;
  onSelect: (service: string) => void;
  onReset: () => void;
};

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export function ServiceMap({ data, labels, selected, onSelect, onReset }: Props) {
  // Region membership is observed in the supplied rows. No service dependencies are inferred.
  const groupMap = new Map<string, ServiceSummary[]>();
  for (const service of data.byService) {
    const region = data.observations.find(row => row.service === service.service)?.region ?? "Region unavailable";
    const group = groupMap.get(region) ?? [];
    group.push(service);
    groupMap.set(region, group);
  }
  const groups = [...groupMap.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const nodes = groups.flatMap(([region, services], groupIndex) => {
    const left = groupIndex === 0;
    const rightGroups = groups.length - 1;
    const y = left ? 50 : 14 + (groupIndex - 1) * 72 / Math.max(1, rightGroups - 1);
    const x = left ? 28 : 72;
    const regionNode = { kind: "region" as const, id: region, x, y, label: region, parentX: 50, parentY: 50 };
    const serviceNodes = services.map((service, i) => ({
      kind: "service" as const,
      id: service.service,
      x: left ? 10 : 90,
      y: left ? services.length === 1 ? 50 : 12 + i * 76 / (services.length - 1) : y + (i - (services.length - 1) / 2) * 12,
      label: labels[service.service] ?? service.service,
      parentX: x,
      parentY: y,
      errorRate: service.errorRate,
      flagged: data.findings.items.some(finding => finding.service === service.service),
    }));
    return [regionNode, ...serviceNodes];
  });
  const priority = data.findings.items[0]?.service;
  return (
    <section id="service-map" className="map-panel" aria-label="Service map">
      <div className="map-heading">
        <div><div className="map-title"><Network size={18}/><h2>Service intelligence</h2></div><p>Observed region membership · select a service to investigate</p></div>
        <div className="map-legend"><span><Circle size={9} fill="currentColor"/> Observed service</span><span className="map-alert-label"><Circle size={9} fill="currentColor"/> Deterioration</span>{selected && <button className="map-reset" onClick={onReset}>All services <ArrowUpRight size={14}/></button>}</div>
      </div>
      <div className="map-scroll">
        <div className="map-canvas">
          <svg className="map-links" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
            <defs><pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="currentColor" opacity=".18"/></pattern></defs>
            <rect width="1000" height="500" fill="url(#grid-dots)"/>
            <ellipse cx="500" cy="250" rx="125" ry="140" className="map-orbit"/>
            <ellipse cx="500" cy="250" rx="235" ry="212" className="map-orbit"/>
            {nodes.map(node => {
              const px = node.parentX * 10, py = node.parentY * 5, x = node.x * 10, y = node.y * 5, mid = (px + x) / 2;
              const highlighted = node.kind === "service" && node.flagged;
              return <path key={node.kind + node.id} className={highlighted ? "map-link flagged-link" : "map-link"} d={`M ${px} ${py} C ${mid} ${py}, ${mid} ${y}, ${x} ${y}`} fill="none" vectorEffect="non-scaling-stroke"/>;
            })}
          </svg>
          <div className="map-core" style={{ left: "50%", top: "50%" }}><Activity size={23}/><small>{selected ? "Selected scope" : "Portfolio"}</small><strong>{data.summary.requests === null ? "—" : compact.format(data.summary.requests)}</strong><span>requests</span></div>
          {nodes.map(node => node.kind === "region" ? (
            <div key={node.id} className="map-region" style={{ left: node.x + "%", top: node.y + "%" }}><span className="region-dot"/>{node.label}</div>
          ) : (
            <button key={node.id} className={`map-node ${node.flagged ? "map-node-alert" : ""} ${node.id === selected ? "map-node-selected" : ""}`} style={{ left: node.x + "%", top: node.y + "%" }}
              aria-label={`Investigate ${node.label}, error rate ${node.errorRate === null ? "unavailable" : node.errorRate.toFixed(3) + "%"}`}
              aria-pressed={selected === node.id} onClick={() => onSelect(node.id)}>
              <span className="map-node-title"><span className="node-marker"/>{node.label}</span>
              <span className="map-node-value">{node.errorRate === null ? "Unavailable" : node.errorRate.toFixed(3) + "%"} {node.id === priority && <span className="map-priority">Priority</span>}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="map-caption">Connections show service-to-region membership, not network dependencies. Node values are weighted error rates in the selected period.</p>
    </section>
  );
}

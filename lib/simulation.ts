// Simulated cluster telemetry for the dashboard demo. Kept out of the page component so the
// rendering code only deals with state, and the "fake data" rules live in one place.

export type ClusterStatus = "HEALTHY" | "CRITICAL" | "HEALING";
export type LogLevel = "info" | "warning" | "error" | "success";

export interface MetricPoint {
  time: number;
  value: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
}

export type MetricKind = "cpu" | "memory";

// [base, random spread] per status: values climb during an outage and settle while healing.
// CRITICAL CPU stays above 90 so the chart agrees with the ">90%" alert in the incident log.
const RANGES: Record<MetricKind, Record<ClusterStatus, [number, number]>> = {
  cpu: { HEALTHY: [20, 15], CRITICAL: [91, 9], HEALING: [40, 10] },
  memory: { HEALTHY: [35, 5], CRITICAL: [90, 10], HEALING: [60, 10] },
};

const SERIES_LENGTH = 20;

export function nextValue(kind: MetricKind, status: ClusterStatus): number {
  const [base, spread] = RANGES[kind][status];
  return base + Math.random() * spread;
}

export function initialSeries(kind: MetricKind): MetricPoint[] {
  return Array.from({ length: SERIES_LENGTH }, (_, i) => ({ time: i, value: nextValue(kind, "HEALTHY") }));
}

/** Drop the oldest point and append a new one, so the chart scrolls like a live feed. */
export function appendPoint(series: MetricPoint[], kind: MetricKind, status: ClusterStatus): MetricPoint[] {
  return [...series.slice(1), { time: Date.now(), value: nextValue(kind, status) }];
}

// A counter is enough for React list keys (crypto.randomUUID needs a secure context).
let logSequence = 0;

export function makeLog(level: LogLevel, message: string): LogEntry {
  logSequence += 1;
  return { id: `log-${logSequence}`, timestamp: new Date().toLocaleTimeString(), level, message };
}

export function initialLogs(): LogEntry[] {
  return [
    makeLog("info", "KubeGuard Agent v1.0.0 initialized"),
    makeLog("info", "Connected to Cluster: production-us-east-1"),
    makeLog("info", "Monitoring enabled for 52 pods"),
  ];
}

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MetricCard } from "@/components/metric-card";

const data = [
  { time: 0, value: 10 },
  { time: 1, value: 20 },
];

const card = (title: string, trend?: string) => (
  <MetricCard title={title} data={data} color="#06b6d4" value="20%" unit="Core Load" trend={trend} />
);

describe("MetricCard", () => {
  beforeEach(() => {
    // jsdom has no layout engine, and Recharts draws nothing in a 0x0 container.
    // Recharts <3.11 measured with getBoundingClientRect(); 3.11+ reads clientWidth/clientHeight
    // (layout size, unaffected by CSS transforms). Stub both so the test doesn't depend on which one.
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 100));
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("fills each chart with its own gradient, through a valid url() reference", () => {
    // Same title twice: ids must be unique per card, not per title.
    const { container } = render(<>{card("Cluster CPU Usage")}{card("Cluster CPU Usage")}</>);
    const fills = [...container.querySelectorAll(".recharts-area-area")].map((el) => el.getAttribute("fill"));
    const gradientIds = [...container.querySelectorAll("linearGradient")].map((el) => el.id);

    expect(fills).toHaveLength(2);
    expect(new Set(gradientIds).size).toBe(2);
    expect(fills).toEqual(gradientIds.map((id) => `url(#${id})`));
    for (const fill of fills) expect(fill).not.toMatch(/\s/);
  });

  it("colours a rising metric red and a falling one green", () => {
    render(<>{card("CPU", "+2.4%")}{card("Memory", "-1.2%")}</>);
    expect(screen.getByText("+2.4%").className).toContain("text-red-400");
    expect(screen.getByText("-1.2%").className).toContain("text-green-400");
  });

  it("shows no badge without a trend", () => {
    render(card("CPU"));
    expect(screen.queryByText(/^[+-]/)).toBeNull();
  });
});

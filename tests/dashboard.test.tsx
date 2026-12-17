import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "@/app/page";

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const outageButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Simulate Outage" });

describe("Dashboard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("walks through a full outage and keeps every log line", () => {
    render(<Dashboard />);
    expect(screen.getByText("HEALTHY")).toBeTruthy();

    fireEvent.click(outageButton());
    expect(screen.getByText("CRITICAL")).toBeTruthy();

    advance(4000);
    expect(screen.getByText("HEALING")).toBeTruthy();

    advance(8000);
    expect(screen.getByText("HEALTHY")).toBeTruthy();
    // Regression: a status change used to reset the log to the startup lines.
    expect(screen.getByText("Monitoring enabled for 52 pods")).toBeTruthy();
    expect(screen.getByText(/OOMKilled/)).toBeTruthy();
    expect(screen.getByText(/Rolling back/)).toBeTruthy();
    expect(screen.getByText(/System stabilized/)).toBeTruthy();
  });

  it("blocks a second outage until the first one is resolved", () => {
    render(<Dashboard />);
    fireEvent.click(outageButton());
    expect(outageButton().disabled).toBe(true);

    advance(12000);
    expect(outageButton().disabled).toBe(false);
  });

  it("leaves no timers behind when it unmounts mid-outage", () => {
    const { unmount } = render(<Dashboard />);
    fireEvent.click(outageButton());
    advance(1500);
    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});

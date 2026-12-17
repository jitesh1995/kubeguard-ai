import { afterEach, describe, expect, it, vi } from "vitest";
import { appendPoint, initialSeries, makeLog, nextValue, type ClusterStatus } from "@/lib/simulation";

// Math.random() returns [0, 1), so these are the extremes of every generated value.
const LOWEST = 0;
const HIGHEST = 0.999999;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("nextValue", () => {
  const statuses: ClusterStatus[] = ["HEALTHY", "HEALING", "CRITICAL"];

  it.each(["cpu", "memory"] as const)("keeps %s a valid percentage in every status", (kind) => {
    for (const status of statuses) {
      vi.spyOn(Math, "random").mockReturnValue(LOWEST);
      expect(nextValue(kind, status)).toBeGreaterThanOrEqual(0);
      vi.spyOn(Math, "random").mockReturnValue(HIGHEST);
      expect(nextValue(kind, status)).toBeLessThanOrEqual(100);
    }
  });

  it.each(["cpu", "memory"] as const)("never lets %s ranges of different statuses overlap", (kind) => {
    const range = (status: ClusterStatus) => {
      vi.spyOn(Math, "random").mockReturnValue(LOWEST);
      const min = nextValue(kind, status);
      vi.spyOn(Math, "random").mockReturnValue(HIGHEST);
      return { min, max: nextValue(kind, status) };
    };
    expect(range("HEALTHY").max).toBeLessThan(range("HEALING").min);
    expect(range("HEALING").max).toBeLessThan(range("CRITICAL").min);
  });

  it("keeps critical CPU above the 90% the alert message claims", () => {
    vi.spyOn(Math, "random").mockReturnValue(LOWEST);
    expect(nextValue("cpu", "CRITICAL")).toBeGreaterThan(90);
  });
});

describe("appendPoint", () => {
  it("slides the window: drops the oldest point, keeps the length, leaves the input alone", () => {
    const before = initialSeries("cpu");
    const snapshot = [...before];
    const after = appendPoint(before, "cpu", "CRITICAL");

    expect(after).toHaveLength(before.length);
    expect(after.slice(0, -1)).toEqual(before.slice(1));
    expect(after.at(-1)?.value).toBeGreaterThan(90);
    expect(before).toEqual(snapshot); // React state must not be mutated
  });
});

describe("makeLog", () => {
  it("gives identical messages different ids, since ids are React keys", () => {
    expect(makeLog("info", "same").id).not.toBe(makeLog("info", "same").id);
  });
});

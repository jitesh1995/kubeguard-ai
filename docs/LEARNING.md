# Learning notes

Short "explain it" notes for each change to this repo: what was built, why, and how to talk about it.

## 2026-12-12 — Security upgrade (Next.js 16.5.1), simulation bug fix, and CI

### What was built
- **Dependency security upgrade.** `next` 16.0.10 → 16.5.1, `react`/`react-dom` 19.2.1 → 19.2.9,
  `eslint-config-next` to match, plus `npm audit fix` for transitive packages. `npm audit` dropped to **0**
  (it reported 2 critical and several high advisories, including Next.js RSC deserialization DoS and request smuggling in rewrites).
- **Bug fix: the outage demo wiped its own incident log.** In `app/page.tsx` the effect that started the live
  feed also *seeded* the charts and logs, and it re-ran whenever `status` changed (`[status]` dependency). Clicking
  "Simulate Outage" set `status` to `CRITICAL`, the effect re-ran, and the logs were reset to the three startup
  lines. "Latency spike", "OOMKilled" and so on disappeared, and the charts jumped back to baseline. Verified in a headless
  browser before and after the fix.
- **`lib/simulation.ts`** went from an empty placeholder to the home of the data rules: typed `MetricPoint` /
  `LogEntry` / `ClusterStatus`, a per-status value range table, `initialSeries`, `appendPoint`, `makeLog`.
- **Lint now passes** (5 errors before: `any` types, setState-in-effect), so it can be enforced in CI.
- **CI** (`.github/workflows/ci.yml`): `npm ci` → lint → `tsc --noEmit` → build → `npm audit --audit-level=high`.
- README: fixed the broken banner path (`public/demo-banner.png`), Next.js 16, Node 20.9+, CI badge, a Checks section.

### How it works
1. **Seeding happens once** through lazy `useState` initializers: `useState(() => initialSeries("cpu"))`. React
   calls the function only on the first render, so a later status change can't reset the data.
2. **The effect only owns the interval.** When `status` changes, React runs the cleanup (`clearInterval`) and starts
   a new interval whose closure sees the new status. Existing points stay because every update is functional:
   `setCpuData(prev => appendPoint(prev, "cpu", status))`.
3. `appendPoint` drops the oldest point and appends a new one (a fixed-length sliding window), which gives the
   scrolling "live feed" look.
4. `useHasMounted()` (`lib/hooks/use-has-mounted.ts`) returns `false` on the server and `true` in the browser via
   `useSyncExternalStore`, so the random, time-based dashboard renders only client-side (no hydration mismatch).

### Key lines to look at
- `app/page.tsx`: the three lazy `useState` initializers and the slimmed-down `useEffect`.
- `lib/simulation.ts`: the `RANGES` table, where all "how does an outage look" numbers live.

### Design choice and alternatives
- **Lazy initializers vs. a "seeded" ref flag in the effect:** a ref flag works, but it keeps two jobs in one effect.
  Splitting "initial state" (initializers) from "subscriptions" (effect) is the idiomatic React model and is what
  the `react-hooks/set-state-in-effect` lint rule pushes you toward.
- **`useReducer`:** a reducer with `TICK`/`LOG`/`SET_STATUS` actions would be the next step if the simulation grew.
  It's overkill for three pieces of state.
- **Log IDs:** a module-level counter rather than `crypto.randomUUID()`, which is only defined in secure contexts
  (HTTPS/localhost) and would crash the page if it were served over plain HTTP.

### How to verify locally
```bash
npm ci
npm run lint && npx tsc --noEmit && npm run build && npm audit --audit-level=high
npm run dev   # click "Simulate Outage": the log keeps every line through CRITICAL → HEALING → HEALTHY
```

### Interview questions
1. **Why did changing `status` wipe the logs?** The effect listed `status` as a dependency and also set the initial
   state, so React re-ran the whole effect, including the reset, on every status change. The fix is to keep
   effects for synchronising with external systems (timers) and initialise state with lazy initializers.
2. **Why functional updates (`prev => ...`) inside `setInterval`?** The interval callback is a closure created once.
   Reading `cpuData` directly would always see the stale value from that render. A functional update always gets the latest state.
3. **What does `useSyncExternalStore`'s third argument do?** It's the server snapshot, used during SSR and hydration.
   Returning `false` there and `true` on the client is a clean way to render client-only UI without an extra render.

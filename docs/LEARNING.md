# Learning notes

Short "explain it" notes for each change to this repo: what was built, why, and how to talk about it.

## 2026-12-16 — Dashboard rendering fixes and first test suite

### What was built
- **Charts filled solid black → proper gradient.** The gradient id came from the card title, so the fill was
  `url(#gradient-Cluster CPU Usage)`. Spaces are not allowed in an unquoted `url()`.
- **Trend badges were blank red/green blocks → readable.** They used `bg-opacity-20`, which Tailwind CSS v4 removed.
  Without it the background was fully opaque and the same colour as the text.
- **Outage timers are cancelled on unmount.** Leaving the page mid-outage used to leave up to seven timers running.
- **Critical CPU is now always above 90%**, so the number on the chart agrees with the ">90%" alert in the log.
- **13 tests** (`tests/`, Vitest + Testing Library), run in CI. The gradient, badge and timer tests fail on the old code.

### How it works
1. `useId()` gives each card an id that is unique and has no spaces. Two cards with the same title no longer clash.
2. `bg-red-500/20` is Tailwind v4's syntax for "this colour at 20% opacity".
3. `schedule()` wraps `setTimeout` and stores each timer id in a ref. An effect's cleanup clears them all, and React
   runs that cleanup on unmount. Clearing a timer that already fired does nothing, so no bookkeeping is needed.

### Key lines to look at
- `components/metric-card.tsx`: `const gradientId = ...useId()`.
- `app/page.tsx`: `outageTimers`, the effect that clears it, and `schedule()`.
- `lib/simulation.ts`: the `RANGES` table.

### Design choice and alternatives
- **`useId` instead of turning the title into a slug.** A slug fixes the spaces, but two cards with the same title
  would still share an id.
- **A ref for the timer ids, not state.** Nothing on screen depends on them, so they shouldn't cause a re-render.
- **Left out on purpose: moving the incident script into a data table.** It would read better, but the bug fix doesn't
  need it, and a small fix is easier to review and revert.
- **Limit of these tests:** jsdom has no layout or painting. The tests check the `fill` attribute and class names;
  the colours themselves were checked in a real browser. Screenshot tests would automate that, at a higher cost.

### How to run and verify locally
```bash
npm ci
npm test
npm run dev   # click "Simulate Outage": tinted charts, readable "+145%" badge, log ends with "System stabilized"
```
If npm 10 crashes with `Cannot read properties of null (reading 'edgesOut')` while *adding* packages, use
`npx npm@11 install ...`. `npm ci` works on both versions.

### Interview questions
1. **Why did lint, types and build all pass while the charts were black?** The broken parts were strings: a CSS
   `url()` and a class name. No tool knew they were invalid, so only looking at the page, or a test on the rendered
   output, could find them.
2. **What breaks when a component doesn't clean up its timers?** The callbacks keep running after it is gone. That
   wastes work, keeps its data in memory, and can cause duplicate updates when the component mounts again.
3. **How do you know a regression test is worth having?** Run it against the old code. If it passes there, it doesn't
   catch the bug.

## 2026-12-15 — Next.js 16.5.2 security release: patching and triage

### What was built
- `next` and `eslint-config-next` 16.5.1 → **16.5.2**, the fixed version in the
  [December 2026 Next.js security release](https://nextjs.org/blog/december-2026-security-release) (8 advisories, 6 rated high).
- `semver` 6.3.1 → 6.3.2 and 7.7.3 → 7.8.6 (transitive, lint tooling only), fixing a regular-expression DoS
  ([GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)). `npm audit` is back to 0.

### How it works: triage, then patch
"Affected version" and "actually exposed" are different questions. Each advisory needs a feature to be in use:

| Advisory | Needs | Used here? |
|---|---|---|
| Credential disclosure via Server Action redirects (GHSA-4f2j-f7g9-g3gf) | A Server Action that redirects | No Server Actions |
| Build artifacts exposed by unsafe `distDir` (GHSA-rq6j-fh97-5944) | Custom `distDir` inside a served folder | No, default `.next` |
| DoS via `HEAD` on streaming routes (GHSA-88fg-wmqf-r2vf) | Streaming route handlers | No `route.ts` files |
| XSS via cross-origin `<Link>` prefetch (GHSA-v7pf-f7p7-pj9g) | Attacker-influenced link targets | No, links are hard-coded or absent |
| Image optimizer DoS, TIFF and PNG (GHSA-8887-pcm3-cj28, GHSA-7v27-pfr2-q832) | Attacker-controlled images at an allowed source | No uploads, no remote images |
| Middleware authorization bypass (GHSA-v3w4-h9c5-whmh) | Query-based auth in middleware | No middleware |
| Turbopack font fetch trusts compromised CAs (GHSA-ccxq-p9j9-rxm5) | Fetching Google Fonts during the build | **Yes**, `next/font/google` |

Only the last one applies, at build time, and it needs an attacker who can intercept the font download with a
trusted certificate. So the real risk was low. We patched the same day anyway: it's a patch-level bump with tests,
and the table stops being true the moment someone adds a Server Action or an upload form.

### Key lines to look at
- `package.json`: exact pins (`"next": "16.5.2"`, no `^`), so a framework upgrade is always a reviewed change.
- `app/layout.tsx`: the `next/font/google` import, which is what makes the font advisory relevant.

### Design choice and alternatives
- **Patch bump only.** React 19.3 is available, but mixing a minor upgrade into a security fix makes it harder to
  review and to revert.
- **Wait a few days before adopting a new release?** That's a sensible default against compromised packages.
  A coordinated security release is the exception: the advisories are public, so waiting has its own risk.
- **`npm audit fix`, never `--force`.** Without `--force`, npm stays inside the declared version ranges.
- `npm audit` did not list the Next.js advisories on release day, so a green audit isn't proof of being patched.
  Follow the framework's own security announcements too.

### How to verify locally
```bash
npm ci
npm ls next semver          # next 16.5.2, semver 6.3.2 / 7.8.6
npm run lint && npx tsc --noEmit && npm run build && npm audit
```

### Interview questions
1. **A critical framework CVE lands. What do you do first?** Check whether the running version is in the affected
   range, then whether the vulnerable feature is used and reachable. That sets the urgency. Then apply the smallest
   fixed version, run the checks, deploy, and confirm the deployed version.
2. **Why patch if you aren't exposed?** Exposure depends on today's code, which changes. A small patch now is cheaper
   than re-checking the analysis on every future pull request.
3. **What is a transitive dependency and how do you fix one?** A package your dependencies pull in (here `semver`,
   through ESLint plugins). If a fixed version fits the parent's range, updating the lockfile is enough. If not,
   upgrade the parent or use npm `overrides`.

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

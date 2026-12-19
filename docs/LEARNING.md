# Learning notes

Short "explain it" notes for each change to this repo: what was built, why, and how to talk about it.

## 2026-12-17 — Automated dependency updates with Dependabot

### What was built
`.github/dependabot.yml`, which tells GitHub's Dependabot to open pull requests when this app's npm packages or
the GitHub Actions used in CI have new releases. December needed two manual Next.js security upgrades
(16.5.1, then 16.5.2). With this file, routine updates come in as small PRs that the existing CI already checks.

### How it works, step by step
1. Every Monday, Dependabot compares `package.json`/`package-lock.json` with the npm registry. Once a month, it
   compares the `uses:` lines in `.github/workflows/` with the actions' latest tags.
2. **Cooldown:** a release must be at least 7 days old before Dependabot proposes it. Most malicious or broken
   npm releases (hijacked maintainer accounts, worm-style attacks) are found and removed within days, so a short
   wait greatly lowers the chance of pulling one in.
3. **Groups** turn many PRs into a few. A dependency joins the *first* group it matches, so order matters:
   - `nextjs`: `next` + `eslint-config-next`. They are released together and must stay on the same version.
   - `react`: `react`, `react-dom` and their `@types/*` packages, which must match each other.
   - `runtime-minor-patch` / `dev-minor-patch`: every other minor/patch update, one PR per dependency type.
4. Major versions of the remaining packages match no group, so each one gets its own PR. Breaking changes are
   reviewed one at a time instead of being hidden in a batch.
5. Each PR runs `.github/workflows/ci.yml` (lint, `tsc`, Vitest, `next build`, `npm audit`), so a green PR means
   the update builds and passes the tests.

### Key lines to look at
- `cooldown.default-days: 7`: the supply-chain delay.
- The `groups:` order: framework groups before the catch-all groups.
- `update-types: ["minor", "patch"]` on the catch-all groups: this is what leaves majors as separate PRs.
- `open-pull-requests-limit: 5`: limits how many PRs can be open at once.

### Design choice and alternatives
- **Dependabot vs. Renovate:** Renovate is more configurable (shared presets, auto-merge rules, a dependency
  dashboard), but it needs a GitHub App installed. Dependabot is built into GitHub, needs only this file, and is
  what most interviewers will already know. For a small app it's enough.
- **Grouped vs. one PR per package:** one PR per package makes it easy to see which update broke the build, but
  makes a lot of noise. Grouping minor/patch updates is the usual middle ground. If a grouped PR fails, its CI
  log shows which package broke the build, and that package can be ignored or updated alone.
- **No auto-merge:** auto-merge would need extra workflow permissions or repository settings. Merging is still a
  manual click after CI is green.
- **Security updates** (PRs for known CVEs) are a separate Dependabot feature, turned on in repository settings.
  The cooldown doesn't apply to them. The `npm audit --audit-level=high` CI step remains the backstop either way.

### How to verify locally
```bash
pip install check-jsonschema
check-jsonschema --builtin-schema vendor.dependabot .github/dependabot.yml   # schema check
```
After the file is merged, the repository's **Insights → Dependency graph → Dependabot** tab shows the last check
and any errors. PRs appear on the next scheduled run.

### Interview questions
1. **How do you keep dependencies up to date without breaking production?** Automated update PRs (Dependabot or
   Renovate) that must pass the same CI as any change: lint, type-check, tests, build and an audit. Minor and
   patch updates are batched. Majors are reviewed one at a time. The lockfile makes every install reproducible.
2. **What is a dependency cooldown, and why use one?** A minimum age before a new release is proposed. Compromised
   npm packages are usually found and unpublished within hours or days, so waiting a week avoids most of them.
   The cost is getting fixes slightly later. Security updates skip the wait, so that cost is small.
3. **Why group `next` with `eslint-config-next`?** They're versioned together. Updating only one leaves the lint
   config out of step with the framework, which can break lint or hide real rule changes. Grouping guarantees
   they move in a single PR.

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

## 2026-12-18: Dependency bumps, and why a passing chart test broke on Recharts 3.11

### What was built
Dependabot opened grouped minor/patch bumps. Three merged as-is (react 19.3.1, tailwindcss 4.3.5,
@testing-library/dom 10.4.2). The runtime group (recharts 3.5.1 → 3.11.3, tailwind-merge 3.7.3) failed CI:
`tests/metric-card.test.tsx` found no chart areas to check. It shipped in #11 with a one-file test fix.

### How it works, step by step
1. jsdom (the fake browser Vitest uses) parses HTML and CSS but does no layout, so every element is 0×0.
2. `ResponsiveContainer` renders nothing when its container is 0×0, so the test fakes a size.
3. Recharts 3.5 (our previous version) measured with `getBoundingClientRect()`, and that is what the test stubbed.
4. Recharts 3.11 measures the layout size with `clientWidth`/`clientHeight` instead. `getBoundingClientRect()`
   includes CSS transforms, so a chart mounted inside a scaling animation (like our framer-motion cards) could
   pick up the wrong size. The test's stub no longer reached the code, the size was 0 again, and nothing rendered.
5. The fix stubs both APIs, so the test doesn't depend on which one the library uses.

### Key lines to look at
- `tests/metric-card.test.tsx`, `beforeEach`: the three `vi.spyOn(HTMLElement.prototype, ...)` calls. The
  `"get"` third argument spies on a property getter (`clientWidth`) rather than a method.
- `node_modules/recharts/lib/util/useElementSize.js`, `getElementSize`: where 3.11 reads `clientWidth`.

### Design choice and alternatives
- **Stub the browser APIs (chosen):** small, local to the test, and keeps the real `ResponsiveContainer` under test.
- **`vi.mock("recharts")` to swap `ResponsiveContainer` for a fixed-size wrapper:** also common, but the test
  would stop covering the component the app actually uses.
- **Pass a fixed `width`/`height` to the chart in the component:** changes production code to suit the test
  environment. Not worth it.
- **Pin recharts at 3.5:** avoids the work but leaves the project drifting behind upstream fixes.

### How to verify locally
```bash
npm ci
npm test                      # 13/13 pass
# To see the original failure, comment out the clientWidth/clientHeight spies and run npm test again.
```

### Interview questions
1. **A minor dependency bump broke a test but not the app. How do you decide where the fix goes?** Read the CI log,
   reproduce locally, and find what changed upstream. Here the library changed how it reads size, and only the
   test environment (jsdom, no layout) depended on the old way. So the fix belongs in the test harness, not the app.
2. **Why group Dependabot updates and keep major versions separate?** Grouping minor/patch updates cuts PR noise.
   Major versions can carry breaking changes, so they get their own PR and a human review.
3. **Why merge Dependabot PRs one at a time?** Each one changes `package-lock.json`. After a merge, the others
   need a rebase so CI tests the exact combination that will land on the default branch.

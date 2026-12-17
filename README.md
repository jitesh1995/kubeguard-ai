
# 🛡️ KubeGuard AI: Autonomous Infrastructure Healing Platform

[![CI](https://github.com/jitesh1995/kubeguard-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/jitesh1995/kubeguard-ai/actions/workflows/ci.yml)

![KubeGuard Demo](public/demo-banner.png)

> **"SREs sleep while KubeGuard fixes production."**

**KubeGuard AI** is a next-generation observability and reduced-latency remediation platform. It uses an autonomous AI agent to monitor Kubernetes clusters in real-time, detect anomalies (like memory leaks or CPU spikes), and perform auto-remediation strategies (like rollbacks or scaling) without human intervention.

---

## 🚀 Key Features

*   **🧠 Autonomous AI Agent**: Analyzes logs and metrics to interpret "why" a crash happened.
*   **⚡ Real-Time Self-Healing**: Detects critical failures and executes fixes (e.g., Rollback, Restart) in seconds.
*   **📊 Live Observability**: animated, real-time visualization of CPU, Memory, and Network topology.
*   **🕸️ Service Mesh Visualization**: Visualizes traffic flow between Ingress, Backend, and Databases.

## 🛠️ Tech Stack

*   **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS (Cyberpunk / Glassmorphism Design)
*   **Visualization**: Recharts & Framer Motion for smooth animations
*   **Icons**: Lucide React

## 💻 Getting Started

1.  **Clone the repository**
    ```bash
    git clone https://github.com/jitesh1995/kubeguard-ai.git
    cd kubeguard-ai
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Run the development server**
    ```bash
    npm run dev
    ```

4.  **Open the dashboard**
    Navigate to [http://localhost:3000](http://localhost:3000).

Requires Node.js 20.9+ (Next.js 16).

### Checks

The same checks run in CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) on every push and pull request:

```bash
npm run lint        # ESLint (next/core-web-vitals + TypeScript rules)
npx tsc --noEmit    # type-check
npm test            # unit and component tests (Vitest)
npm run build       # production build
npm audit --audit-level=high
```

## 🎮 How to Run the Demo

1.  Open the dashboard.
2.  Observe the **"HEALTHY"** state. Metrics are low, traffic is flowing smoothly.
3.  Click the red **"Simulate Outage"** button in the top right.
4.  😱 **Watch the Chaos**:
    *   Status turns **CRITICAL**.
    *   CPU/Memory spikes.
    *   Traffic lines turn red.
    *   Logs show "POD OOMKilled" errors.
5.  🤖 **Watch the AI Fix It**:
    *   The Agent Terminal will show the AI analyzing the crash dump.
    *   It identifies the root cause (Memory Leak).
    *   It executes a **Rollback**.
    *   System returns to **HEALTHY** automatically.

---

## 🔮 Future Roadmap

*   Integration with Prometheus/Grafana for real metric ingestion.
*   LLM Integration (OpenAI/Anthropic) for dynamic log analysis.
*   Slack/PagerDuty alerts.

---

Made with ❤️ by [jitesh1995](https://github.com/jitesh1995)

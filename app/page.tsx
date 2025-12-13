
"use client";

import { useState, useEffect } from "react";
import { MetricCard } from "@/components/metric-card";
import { AgentTerminal } from "@/components/agent-terminal";
import { generateMetricData, generateLog } from "@/lib/simulation"; // We will create this next
import { Play, RotateCw, AlertTriangle, ShieldCheck, Activity } from "lucide-react";

export default function Dashboard() {
  const [cpuData, setCpuData] = useState<any[]>([]);
  const [memData, setMemData] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [status, setStatus] = useState<"HEALTHY" | "CRITICAL" | "HEALING">("HEALTHY");
  const [isClient, setIsClient] = useState(false);

  // Simulation Logic
  useEffect(() => {
    setIsClient(true);
    // Initial data
    const initialData = Array.from({ length: 20 }, (_, i) => ({
      time: i,
      value: 20 + Math.random() * 10
    }));
    setCpuData(initialData);
    setMemData(initialData.map(d => ({ ...d, value: 30 + Math.random() * 5 })));

    setLogs([
      { id: '1', timestamp: new Date().toLocaleTimeString(), level: 'info', message: 'KubeGuard Agent v1.0.0 initialized' },
      { id: '2', timestamp: new Date().toLocaleTimeString(), level: 'info', message: 'Connected to Cluster: production-us-east-1' },
      { id: '3', timestamp: new Date().toLocaleTimeString(), level: 'info', message: 'Monitoring enabled for 52 pods' },
    ]);

    const interval = setInterval(() => {
      setCpuData(prev => {
        const newVal = status === 'CRITICAL' ? 80 + Math.random() * 20 : (status === 'HEALING' ? 40 + Math.random() * 10 : 20 + Math.random() * 15);
        const newEntry = { time: Date.now(), value: newVal };
        return [...prev.slice(1), newEntry];
      });

      setMemData(prev => {
        const newVal = status === 'CRITICAL' ? 90 + Math.random() * 10 : (status === 'HEALING' ? 60 + Math.random() * 10 : 35 + Math.random() * 5);
        const newEntry = { time: Date.now(), value: newVal };
        return [...prev.slice(1), newEntry];
      });

    }, 1000);

    return () => clearInterval(interval);
  }, [status]);


  const triggerCrash = () => {
    setStatus("CRITICAL");
    addLog("warning", "Latency spike detected on ingress-controller-4f2a");
    setTimeout(() => addLog("error", "POD OOMKilled: backend-api-service-3 (Exit Code 137)"), 1500);
    setTimeout(() => addLog("error", "Critical alerts firing: High CPU Usage (>90%)"), 2500);

    // AI Intervention
    setTimeout(() => {
      setStatus("HEALING");
      addLog("info", "AI AGENT: Analyzing crash dump...");
    }, 4000);

    setTimeout(() => {
      addLog("info", "AI AGENT: Root cause identified - Memory leak in image processing service.");
    }, 6000);

    setTimeout(() => {
      addLog("info", "AI AGENT: Action - Rolling back to stable revision v2.3.1");
    }, 8000);

    setTimeout(() => {
      addLog("success", "Rollback successful. Verifying health checks...");
    }, 10000);

    setTimeout(() => {
      setStatus("HEALTHY");
      addLog("success", "System stablized. Incident report generated #892.");
    }, 12000);
  };

  const addLog = (level: "info" | "warning" | "error" | "success", message: string) => {
    setLogs(prev => [...prev, { id: Math.random().toString(), timestamp: new Date().toLocaleTimeString(), level, message }]);
  };

  if (!isClient) {
    return null; // Don't render anything on the server until mounted
  }

  return (
    <div className="min-h-screen grid-bg p-8 text-white relative">
      {/* Header */}
      <header className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-4xl font-bold tracking-tight neon-text flex items-center gap-3">
            <ShieldCheck className="w-10 h-10 text-brand-cyan" />
            KubeGuard AI
          </h1>
          <p className="text-slate-400 mt-2">Autonomous Infrastructure Healing Platform</p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`px-4 py-2 rounded-full border flex items-center gap-2 ${status === 'HEALTHY' ? 'bg-green-500/10 border-green-500/50 text-green-400' :
            status === 'CRITICAL' ? 'bg-red-500/10 border-red-500/50 text-red-500 animate-pulse' :
              'bg-yellow-500/10 border-yellow-500/50 text-yellow-400'
            }`}>
            <Activity className="w-4 h-4" />
            <span className="font-bold tracking-wider">{status}</span>
          </div>
          <button
            onClick={triggerCrash}
            disabled={status !== 'HEALTHY'}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-semibold transition-all shadow-lg shadow-red-900/20 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4" />
            Simulate Outage
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6 h-[70vh]">
        {/* Left Column: Metrics */}
        <div className="col-span-8 grid grid-rows-2 gap-6 h-full">
          <div className="grid grid-cols-2 gap-6">
            <MetricCard
              title="Cluster CPU Usage"
              data={cpuData}
              color="#06b6d4"
              value={`${Math.round(cpuData[cpuData.length - 1]?.value || 0)}%`}
              unit="Core Load"
              trend={status === 'CRITICAL' ? "+145%" : "+2.4%"}
            />
            <MetricCard
              title="Memory Consumption"
              data={memData}
              color="#8b5cf6"
              value={`${Math.round(memData[memData.length - 1]?.value || 0)}%`}
              unit="RAM Alloc"
              trend={status === 'CRITICAL' ? "+89%" : "-1.2%"}
            />
          </div>

          {/* Bottom Panel: Network Map (Simplified placeholder for now) */}
          <div className="glass-panel rounded-xl p-6 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-brand-cyan/5 to-purple-500/5 pointer-events-none" />
            <h3 className="text-gray-400 text-sm uppercase tracking-wider font-semibold mb-4">Service Mesh Topology</h3>

            <div className="flex items-center justify-center h-full pb-10 gap-8">
              <div className="w-24 h-24 rounded-full border-2 border-brand-cyan bg-brand-cyan/10 flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.3)] z-10">
                <span className="text-xs font-bold">Ingress</span>
              </div>

              {/* Animated connecting line */}
              <div className="h-1 w-32 bg-slate-700 relative overflow-hidden">
                <div className={`absolute top-0 left-0 h-full w-full bg-brand-cyan/50 ${status === 'CRITICAL' ? 'bg-red-500' : ''}`}
                  style={{ transform: 'translateX(-100%)', animation: 'slide 1.5s infinite linear' }} />
              </div>

              <div className={`w-24 h-24 rounded-full border-2 flex items-center justify-center z-10 transition-colors duration-500 ${status === 'CRITICAL' ? 'border-red-500 bg-red-500/20 shadow-[0_0_50px_rgba(239,68,68,0.6)]' : 'border-purple-500 bg-purple-500/10 shadow-[0_0_30px_rgba(139,92,246,0.3)]'
                }`}>
                <span className="text-xs font-bold text-center">Backend API<br />(Target)</span>
              </div>

              <div className="h-1 w-32 bg-slate-700 relative overflow-hidden">
                <div className={`absolute top-0 left-0 h-full w-full bg-purple-500/50 ${status === 'CRITICAL' ? 'bg-red-500' : ''}`}
                  style={{ transform: 'translateX(-100%)', animation: 'slide 1.5s infinite linear', animationDelay: '0.5s' }} />
              </div>

              <div className="w-24 h-24 rounded-full border-2 border-slate-500 bg-slate-500/10 flex items-center justify-center z-10">
                <span className="text-xs font-bold">DB Cluster</span>
              </div>
            </div>

            <style jsx>{`
                @keyframes slide {
                  0% { transform: translateX(-100%); }
                  100% { transform: translateX(100%); }
                }
              `}</style>
          </div>
        </div>

        {/* Right Column: AI Terminal */}
        <div className="col-span-4 h-full">
          <AgentTerminal logs={logs} />
        </div>
      </div>
    </div>
  );
}

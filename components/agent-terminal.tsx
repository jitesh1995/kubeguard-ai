
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal as TerminalIcon, ShieldAlert, CheckCircle, Activity } from "lucide-react";

interface Log {
    id: string;
    timestamp: string;
    level: "info" | "warning" | "error" | "success";
    message: string;
}

export function AgentTerminal({ logs }: { logs: Log[] }) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [logs]);

    return (
        <div className="glass-panel rounded-xl h-full flex flex-col font-mono text-sm overflow-hidden">
            <div className="bg-slate-900/50 p-3 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <TerminalIcon className="w-4 h-4 text-brand-cyan" />
                    <span className="text-gray-300 font-semibold">KubeGuard AI Agent Output</span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    <span className="text-xs text-green-500">Live</span>
                </div>
            </div>

            <div ref={scrollRef} className="flex-grow p-4 overflow-y-auto space-y-3 scroll-smooth">
                <AnimatePresence initial={false}>
                    {logs.map((log) => (
                        <motion.div
                            key={log.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex items-start space-x-3"
                        >
                            <span className="text-slate-500 text-xs shrink-0 pt-1">{log.timestamp}</span>
                            <div className="flex-grow break-words">
                                {log.level === 'error' && <span className="text-red-500 font-bold mr-2">[CRITICAL]</span>}
                                {log.level === 'warning' && <span className="text-yellow-500 font-bold mr-2">[WARN]</span>}
                                {log.level === 'success' && <span className="text-green-500 font-bold mr-2">[FIXED]</span>}
                                {log.level === 'info' && <span className="text-blue-400 font-bold mr-2">[INFO]</span>}
                                <span className={
                                    log.level === 'error' ? 'text-red-200' :
                                        log.level === 'success' ? 'text-green-200' :
                                            'text-slate-300'
                                }>
                                    {log.message}
                                </span>
                            </div>
                        </motion.div>
                    ))}
                    {logs.length === 0 && (
                        <div className="text-slate-600 italic">Waiting for system events...</div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

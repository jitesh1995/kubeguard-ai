
"use client";

import { useId } from "react";
import { AreaChart, Area, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { MetricPoint } from "@/lib/simulation";

interface MetricCardProps {
    title: string;
    data: MetricPoint[];
    color: string;
    value: string;
    unit: string;
    trend?: string;
}

export function MetricCard({ title, data, color, value, unit, trend }: MetricCardProps) {
    // Not derived from `title`: titles contain spaces, and an unquoted url(#...) with spaces is
    // invalid, so the browser drops the gradient and fills the area with solid black.
    const gradientId = `gradient-${useId()}`;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-xl p-4 flex flex-col h-full border-t-2"
            style={{ borderColor: color }}
        >
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h3 className="text-gray-400 text-sm uppercase tracking-wider font-semibold">{title}</h3>
                    <div className="flex items-baseline mt-1 space-x-2">
                        <span className="text-2xl font-bold font-mono text-white">{value}</span>
                        <span className="text-gray-500 text-xs">{unit}</span>
                    </div>
                </div>
                {trend && (
                    <span className={cn("text-xs px-2 py-1 rounded", trend.startsWith('+') ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400")}>
                        {trend}
                    </span>
                )}
            </div>

            <div className="flex-grow w-full h-[100px] mt-2">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                                <stop offset="95%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                            labelStyle={{ display: 'none' }}
                        />
                        <Area
                            type="monotone"
                            dataKey="value"
                            stroke={color}
                            strokeWidth={2}
                            fillOpacity={1}
                            fill={`url(#${gradientId})`}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
}

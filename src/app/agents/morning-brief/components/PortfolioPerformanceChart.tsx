'use client';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { HistoricalDataPoint } from '../services/crm-service';
import { cn } from '@/lib/utils';

interface PortfolioPerformanceChartProps {
    data: HistoricalDataPoint[];
    period: '1m' | 'qtd' | 'ytd' | '1y';
    benchmarkData?: HistoricalDataPoint[];
    benchmarkLabel?: string;
    className?: string;
}

export function PortfolioPerformanceChart({ data, period, benchmarkData, benchmarkLabel, className }: PortfolioPerformanceChartProps) {
    if (!data || data.length === 0) {
        return (
            <div className={cn("h-[200px] flex items-center justify-center text-muted-foreground text-sm bg-muted/10 rounded-xl", className)}>
                No performance data available
            </div>
        );
    }

    const startValue = data[0].value;
    const endValue = data[data.length - 1].value;
    const isPositive = endValue >= startValue;

    // Merge portfolio and benchmark data
    const mergedData = data.map((point, index) => {
        const result: any = {
            date: point.date,
            portfolio: point.value
        };

        if (benchmarkData && benchmarkData[index]) {
            // Normalize benchmark to start at same value as portfolio for comparison
            const benchmarkStart = benchmarkData[0].value;
            const benchmarkCurrent = benchmarkData[index].value;
            const benchmarkNormalized = (benchmarkCurrent / benchmarkStart) * startValue;
            result.benchmark = benchmarkNormalized;
        }

        return result;
    });

    // Gradient definitions
    const portfolioColor = "#10b981"; // Emerald-500
    const benchmarkColor = "#3b82f6"; // Blue-500

    return (
        <div className={cn("w-full h-[200px] mt-4", className)}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={mergedData}
                    margin={{
                        top: 5,
                        right: 0,
                        left: 0,
                        bottom: 0,
                    }}
                >
                    <defs>
                        <linearGradient id="colorPortfolio" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={portfolioColor} stopOpacity={0.2} />
                            <stop offset="95%" stopColor={portfolioColor} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorBenchmark" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={benchmarkColor} stopOpacity={0.1} />
                            <stop offset="95%" stopColor={benchmarkColor} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <XAxis
                        dataKey="date"
                        hide={true}
                    />
                    <YAxis
                        hide={true}
                        domain={['auto', 'auto']}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'hsl(var(--card))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        }}
                        labelStyle={{ color: 'hsl(var(--muted-foreground))', fontSize: '10px', marginBottom: '2px' }}
                        itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                        formatter={(value: number, name: string) => {
                            const label = name === 'portfolio' ? 'Portfolio' : benchmarkLabel || 'Benchmark';
                            return [`$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, label];
                        }}
                        labelFormatter={(label) => new Date(label).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    />
                    <Area
                        type="monotone"
                        dataKey="portfolio"
                        stroke={portfolioColor}
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorPortfolio)"
                    />
                    {benchmarkData && benchmarkData.length > 0 && (
                        <Area
                            type="monotone"
                            dataKey="benchmark"
                            stroke={benchmarkColor}
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            fillOpacity={1}
                            fill="url(#colorBenchmark)"
                        />
                    )}
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

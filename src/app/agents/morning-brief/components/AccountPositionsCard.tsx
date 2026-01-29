'use client';

import { useState, useEffect } from 'react';
import { Account, Position, getAccountHistory, getBenchmarkHistory, HistoricalDataPoint, Benchmark } from '../services/crm-service';
import { cn } from '@/lib/utils';
import { ArrowUpRight, ArrowDownRight, X, PieChart, TrendingUp, ChevronUp, ChevronDown } from 'lucide-react';
import { PortfolioPerformanceChart } from './PortfolioPerformanceChart';

interface AccountPositionsCardProps {
    account: Account;
    positions: Position[];
    onClose: () => void;
    className?: string;
    clientViewMode?: boolean;
    onClientViewToggle?: () => void;
}

export function AccountPositionsCard({ account, positions, onClose, className, clientViewMode = false, onClientViewToggle }: AccountPositionsCardProps) {
    const [period, setPeriod] = useState<'1m' | 'qtd' | 'ytd' | '1y'>('ytd');
    const [historicalData, setHistoricalData] = useState<HistoricalDataPoint[]>([]);
    const [positionsExpanded, setPositionsExpanded] = useState(true);
    const [selectedBenchmark, setSelectedBenchmark] = useState<Benchmark | null>(null);
    const [benchmarkData, setBenchmarkData] = useState<HistoricalDataPoint[]>([]);

    useEffect(() => {
        // Fetch historical data when account or period changes
        getAccountHistory(account.id, period).then(data => setHistoricalData(data));
    }, [account.id, period]);

    useEffect(() => {
        // Fetch benchmark data when benchmark or period changes
        if (selectedBenchmark) {
            getBenchmarkHistory(selectedBenchmark, period).then(data => setBenchmarkData(data));
        } else {
            setBenchmarkData([]);
        }
    }, [selectedBenchmark, period]);

    const getPeriodReturn = () => {
        switch (period) {
            case '1m': return account.mtd;
            case 'qtd': return account.qtd;
            case 'ytd': return account.ytd;
            case '1y': return account.oneYear;
            default: return account.ytd;
        }
    };

    const periodReturn = getPeriodReturn();

    const benchmarkLabels: Record<Benchmark, string> = {
        'SPX': 'S&P 500',
        'NASDAQ': 'NASDAQ',
        'DJI': 'Dow Jones',
        'RUSSELL': 'Russell 2000'
    };

    const benchmarkReturn = (selectedBenchmark && benchmarkData.length > 0)
        ? ((benchmarkData[benchmarkData.length - 1].value - benchmarkData[0].value) / benchmarkData[0].value) * 100
        : 0;

    return (
        <div className={cn("flex flex-col gap-4", className)}>
            {/* Top Card: Chart & Toggles */}
            <div className="flex flex-col p-4 min-h-[300px] relative">
                {/* Client View Toggle - Top right above returns */}
                {onClientViewToggle && (
                    <div className="absolute top-2 right-4 z-20">
                        <button
                            onClick={onClientViewToggle}
                            className="text-[10px] font-medium text-foreground/70 hover:text-foreground transition-colors uppercase tracking-wider"
                        >
                            {clientViewMode ? '✕' : 'Client View'}
                        </button>
                    </div>
                )}

                {/* Return % - Keep at top right */}
                <div className="absolute top-8 right-4 z-10 flex items-center gap-6">
                    {/* Benchmark Return */}
                    {selectedBenchmark && benchmarkData.length > 0 && (
                        <div className={cn(
                            "flex items-center gap-1 font-bold text-sm",
                            benchmarkReturn >= 0 ? "text-blue-600 dark:text-blue-400" : "text-blue-600 dark:text-blue-400"
                        )}>
                            <span className="text-xs font-medium text-muted-foreground uppercase mr-1">{selectedBenchmark}</span>
                            {benchmarkReturn >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                            {Math.abs(benchmarkReturn).toFixed(2)}%
                        </div>
                    )}

                    {/* Portfolio Return */}
                    <div className={cn(
                        "flex items-center gap-1 font-bold text-sm",
                        periodReturn >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    )}>
                        {selectedBenchmark && <span className="text-xs font-medium text-muted-foreground uppercase mr-1">PORTFOLIO</span>}
                        {periodReturn >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                        {Math.abs(periodReturn).toFixed(2)}%
                    </div>
                </div>

                {/* Chart */}
                <div className="h-[200px] mt-8 w-full">
                    <PortfolioPerformanceChart
                        period={period}
                        data={historicalData}
                        benchmarkData={selectedBenchmark ? benchmarkData : undefined}
                        benchmarkLabel={selectedBenchmark ? benchmarkLabels[selectedBenchmark] : undefined}
                        className="h-full mt-0"
                    />
                </div>

                {/* Controls at Bottom - Timeframes (left) and Benchmarks (right) */}
                <div className="flex items-center justify-between gap-4 mt-4">
                    {/* Time Period Toggles - Left */}
                    <div className="flex bg-background/50 rounded-lg p-0.5">
                        {(['1m', 'qtd', 'ytd', '1y'] as const).map((p) => (
                            <button
                                key={p}
                                onClick={() => setPeriod(p)}
                                className={cn(
                                    "px-2 py-0.5 text-[10px] font-bold uppercase rounded-md transition-all min-w-[32px]",
                                    period === p
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                )}
                            >
                                {p}
                            </button>
                        ))}
                    </div>

                    {/* Benchmark Selector - Right */}
                    <div className="flex gap-1 bg-background/50 rounded-lg p-0.5">
                        <button
                            onClick={() => setSelectedBenchmark(null)}
                            className={cn(
                                "px-2 py-0.5 text-[10px] font-bold rounded-md transition-all",
                                selectedBenchmark === null
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                            )}
                        >
                            No Benchmark
                        </button>
                        {(['SPX', 'NASDAQ', 'DJI', 'RUSSELL'] as Benchmark[]).map((b) => (
                            <button
                                key={b}
                                onClick={() => setSelectedBenchmark(b)}
                                className={cn(
                                    "px-2 py-0.5 text-[10px] font-bold rounded-md transition-all whitespace-nowrap",
                                    selectedBenchmark === b
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                )}
                            >
                                {benchmarkLabels[b]}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Card: Account Info & Positions */}
            <div className={cn("bg-card/50 border border-border rounded-xl shadow-sm flex flex-col overflow-hidden flex-shrink-0", positionsExpanded && "flex-1 min-h-0")}>
                {/* Header */}
                <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between gap-4">
                    {/* Account Name & Info */}
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                            <h2 className="text-lg font-bold truncate">{account.name}</h2>
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-500 text-[10px] font-bold uppercase tracking-wider border border-amber-500/20 whitespace-nowrap">
                                {account.type}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono ml-1">
                                {account.id}
                            </span>
                        </div>
                    </div>

                    {/* Total Balance */}
                    <div className="flex items-center gap-2 mr-2">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Total Balance</span>
                        <span className="font-bold text-lg">${account.balance.toLocaleString()}</span>
                    </div>

                    {/* Close Button */}
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground rounded-full transition-colors -mr-2"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-0 flex flex-col">
                    {/* Positions Section Header & Toggle */}
                    <div
                        className="flex justify-between items-center px-5 py-2 border-b border-border/40 dark:border-white/5 bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors sticky top-0"
                        onClick={() => setPositionsExpanded(!positionsExpanded)}
                    >
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Positions ({positions.length})
                        </h4>
                        {positionsExpanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronUp className="w-4 h-4 text-muted-foreground" />}
                    </div>

                    {/* Positions List */}
                    {positionsExpanded && (
                        <div className="flex-1">
                            <div className="sticky top-[33px] bg-card z-10 border-b border-border/40 dark:border-white/5 px-5 py-2 grid grid-cols-12 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                <div className="col-span-4">Symbol</div>
                                <div className="col-span-2 text-right">Quantity</div>
                                <div className="col-span-2 text-right">Price</div>
                                <div className="col-span-4 text-right">Market Value</div>
                            </div>

                            <div className="divide-y divide-border/40 dark:divide-white/5">
                                {positions.map((position, idx) => (
                                    <div key={idx} className="px-5 py-3 grid grid-cols-12 items-center hover:bg-muted/30 transition-colors group">
                                        {/* Symbol Col */}
                                        <div className="col-span-4 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <div className="font-bold text-sm">{position.symbol}</div>
                                                <div className="hidden sm:block text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                                                    {position.type}
                                                </div>
                                            </div>
                                            <div className="text-xs text-muted-foreground truncate pr-2">{position.name}</div>
                                        </div>

                                        {/* Qty Col */}
                                        <div className="col-span-2 text-right">
                                            <div className="text-sm font-medium">{position.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })}</div>
                                        </div>

                                        {/* Price Col */}
                                        <div className="col-span-2 text-right">
                                            <div className="text-sm font-medium">${position.price.toLocaleString()}</div>
                                        </div>

                                        {/* Value Col */}
                                        <div className="col-span-4 text-right">
                                            <div className="text-sm font-bold">${position.value.toLocaleString()}</div>
                                            <div className={cn(
                                                "text-xs flex items-center justify-end gap-1 font-medium",
                                                position.dayChangePercent >= 0 ? "text-emerald-600 dark:text-emerald-500" : "text-rose-600 dark:text-rose-500"
                                            )}>
                                                {position.dayChangePercent >= 0 ? '+' : ''}{position.dayChangePercent.toFixed(2)}%
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {positions.length === 0 && (
                                <div className="p-8 text-center text-muted-foreground">
                                    No positions found for this account.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

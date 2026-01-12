'use client';

import { useState, useEffect } from 'react';
import { Bot, AlertTriangle, TrendingDown, CheckCircle, DollarSign, ArrowRight, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

import { cn } from '@/lib/utils';
import { getMarginAccounts, diagnoseAccount, type MarginAccount, type MarginDiagnosis } from '@/app/actions/margin-analysis';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function MarginAgentPage() {
    const [accounts, setAccounts] = useState<MarginAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedAccount, setSelectedAccount] = useState<MarginAccount | null>(null);
    const [diagnosis, setDiagnosis] = useState<MarginDiagnosis | null>(null);
    const [diagnosing, setDiagnosing] = useState(false);
    const [filterStatus, setFilterStatus] = useState<'All' | 'Call' | 'Warning'>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [accountSearchQuery, setAccountSearchQuery] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        const data = await getMarginAccounts();
        setAccounts(data);
        setLoading(false);
    };

    const handleAccordionChange = async (value: string) => {
        if (!value) {
            setSelectedAccount(null);
            return;
        }

        const account = accounts.find(a => a.id === value);
        if (account) {
            setSelectedAccount(account);
            setDiagnosing(true);
            const result = await diagnoseAccount(account);
            setDiagnosis(result);
            setDiagnosing(false);
        }
    };

    const filteredAccounts = accounts.filter(account => {
        const matchesSearch = account.accountNumber.toLowerCase().includes(accountSearchQuery.toLowerCase());
        if (!matchesSearch) return false;

        if (filterStatus === 'All') return true;
        if (filterStatus === 'Call') return account.status === 'Call' || account.status === 'House Call';
        if (filterStatus === 'Warning') return account.status === 'Warning';
        return true;
    });

    const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    const formatDate = (date: Date) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Safe': return 'text-emerald-500 bg-emerald-500/10';
            case 'Warning': return 'text-yellow-500 bg-yellow-500/10';
            case 'Call': return 'text-red-500 bg-red-500/10';
            case 'House Call': return 'text-destructive bg-destructive/10';
            default: return 'text-muted-foreground bg-muted';
        }
    };

    return (
        <div className="min-h-screen bg-background p-8 relative">
            <div className="max-w-[1800px] mx-auto space-y-8">
                {/* Header */}


                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <Card
                        className={cn(
                            "border-border/50 shadow-sm cursor-pointer transition-all hover:border-primary/50",
                            filterStatus === 'All' ? "ring-2 ring-primary border-primary" : ""
                        )}
                        onClick={() => setFilterStatus('All')}
                    >
                        <CardContent className="p-6 flex flex-row items-center justify-between space-y-0">
                            <h3 className="tracking-tight text-lg font-medium">All Account</h3>
                            <div className="text-4xl font-bold">{accounts.length}</div>
                        </CardContent>
                    </Card>
                    <Card
                        className={cn(
                            "border-border/50 shadow-sm cursor-pointer transition-all hover:border-yellow-500/50",
                            filterStatus === 'Warning' ? "ring-2 ring-yellow-500 border-yellow-500" : ""
                        )}
                        onClick={() => setFilterStatus('Warning')}
                    >
                        <CardContent className="p-6 flex flex-row items-center justify-between space-y-0">
                            <h3 className="tracking-tight text-lg font-medium">At Risk (Warning)</h3>
                            <div className="text-4xl font-bold">{accounts.filter(a => a.status === 'Warning').length}</div>
                        </CardContent>
                    </Card>
                    <Card
                        className={cn(
                            "border-border/50 shadow-sm cursor-pointer transition-all hover:border-red-500/50",
                            filterStatus === 'Call' ? "ring-2 ring-red-500 border-red-500" : ""
                        )}
                        onClick={() => setFilterStatus('Call')}
                    >
                        <CardContent className="p-6 flex flex-row items-center justify-between space-y-0">
                            <h3 className="tracking-tight text-lg font-medium">In Call</h3>
                            <div className="text-4xl font-bold">{accounts.filter(a => a.status === 'Call' || a.status === 'House Call').length}</div>
                        </CardContent>
                    </Card>
                </div>

                {/* Main List */}
                <Card className="border-border/50 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border/50 dark:border-white/5">
                        <div className="flex items-center gap-6">
                            <CardTitle>Account Status</CardTitle>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant={filterStatus === 'All' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    onClick={() => setFilterStatus('All')}
                                    className="h-7 text-xs"
                                >
                                    All
                                </Button>
                                <Button
                                    variant={filterStatus === 'Warning' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    onClick={() => setFilterStatus('Warning')}
                                    className={cn(
                                        "h-7 text-xs",
                                        filterStatus === 'Warning' && "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-500/20"
                                    )}
                                >
                                    At Risk
                                </Button>
                                <Button
                                    variant={filterStatus === 'Call' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    onClick={() => setFilterStatus('Call')}
                                    className={cn(
                                        "h-7 text-xs",
                                        filterStatus === 'Call' && "bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                                    )}
                                >
                                    In Call
                                </Button>
                            </div>
                        </div>
                        <div className="relative w-[300px]">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search accounts..."
                                className="pl-9"
                                value={accountSearchQuery}
                                onChange={(e) => setAccountSearchQuery(e.target.value)}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="p-8 space-y-4">
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                            </div>
                        ) : (
                            <Accordion type="single" collapsible onValueChange={handleAccordionChange} className="w-full">
                                {filteredAccounts.map((account) => (
                                    <AccordionItem key={account.id} value={account.id} className="border-b border-border/40 dark:border-white/5 last:border-0">
                                        <AccordionTrigger className="px-6 hover:bg-muted/30 transition-colors hover:no-underline py-4">
                                            {(() => {
                                                const moneyMarketValue = account.positions.reduce((sum, p) => p.assetClass === 'Cash' ? sum + p.marketValue : sum, 0);
                                                const securityMarketValue = account.positions.reduce((sum, p) => p.assetClass !== 'Cash' ? sum + p.marketValue : sum, 0);
                                                // Cash Balance is the residual: Total Equity - (Securities + Money Market)
                                                // This effectively isolates "Pure Cash" vs "Money Market"
                                                const cashBalance = account.totalEquity - (securityMarketValue + moneyMarketValue);

                                                return (
                                                    <div className="grid grid-cols-[1.2fr_1.5fr_1.5fr_1.5fr_1.5fr_1.5fr_0.8fr_1fr] gap-4 items-center w-full pr-4 text-sm">
                                                        <div>
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Account</div>
                                                            <div className="font-semibold text-base flex items-center gap-2">
                                                                {account.accountNumber}
                                                            </div>
                                                        </div>

                                                        <div className="text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Market Value</div>
                                                            <div className="font-mono font-medium">{formatCurrency(securityMarketValue)}</div>
                                                        </div>

                                                        <div className="text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Money Market Funds</div>
                                                            <div className="font-mono font-medium text-emerald-500">{formatCurrency(moneyMarketValue)}</div>
                                                        </div>

                                                        <div className="text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Cash</div>
                                                            <div className={cn("font-mono font-medium", cashBalance < 0 ? "text-destructive" : "")}>
                                                                {formatCurrency(cashBalance)}
                                                            </div>
                                                        </div>

                                                        <div className="text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Total Value</div>
                                                            <div className="font-mono font-bold">{formatCurrency(account.totalEquity)}</div>
                                                        </div>

                                                        <div className="text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Excess Liq</div>
                                                            <div className={cn("font-mono font-bold", account.excessLiquidity < 0 ? "text-destructive" : "text-emerald-500")}>
                                                                {account.excessLiquidity < 0 ? (
                                                                    <>
                                                                        <span className="text-[10px] uppercase font-bold text-destructive mr-1">Cash Due</span>
                                                                        {formatCurrency(Math.abs(account.excessLiquidity))}
                                                                    </>
                                                                ) : (
                                                                    `+${formatCurrency(account.excessLiquidity)}`
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-col items-end">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Status</div>
                                                            <Badge variant="outline" className={cn("text-xs font-normal", getStatusColor(account.status))}>
                                                                {account.status}
                                                            </Badge>
                                                        </div>

                                                        <div className="text-right flex flex-col items-end">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Suggestion</div>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-6 px-2 text-xs text-primary dark:text-blue-400 hover:text-primary/80 dark:hover:text-blue-300 hover:bg-primary/10 dark:hover:bg-blue-400/10"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    // Placeholder for future Gemini integration
                                                                }}
                                                            >
                                                                <span className="flex items-center gap-1">
                                                                    <Bot className="w-3 h-3" />
                                                                    Ask Maven
                                                                </span>
                                                            </Button>
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </AccordionTrigger>
                                        <AccordionContent className="bg-muted/10 px-6 py-6 border-b border-border/50">
                                            {/* Details Content */}
                                            <div className="space-y-6">


                                                {/* Diagnosis Result */}
                                                {diagnosing && selectedAccount?.id === account.id ? (
                                                    <div className="space-y-4">
                                                        <Skeleton className="h-24 w-full" />
                                                        <Skeleton className="h-24 w-full" />
                                                    </div>
                                                ) : diagnosis && selectedAccount?.id === account.id && (
                                                    <>
                                                        {/* Fee Check */}
                                                        {diagnosis.projectedFeeShortfall > 0 && (
                                                            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
                                                                <div className="flex items-start gap-3">
                                                                    <DollarSign className="w-5 h-5 mt-0.5" />
                                                                    <div>
                                                                        <h4 className="font-semibold">Advisory Fee Alert</h4>
                                                                        <p className="text-sm opacity-90">
                                                                            The upcoming monthly fee of {formatCurrency(account.advisoryFeeDue)} will push this account into a deficit of {formatCurrency(diagnosis.projectedFeeShortfall)}.
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Positions List and Activity Tabs are below */}
                                                    </>
                                                )}


                                                {/* Tabs for Positions and Activity */}
                                                <Tabs defaultValue="positions" className="w-full">
                                                    <div className="flex items-center justify-between mb-4">
                                                        <TabsList>
                                                            <TabsTrigger value="positions">Positions</TabsTrigger>
                                                            <TabsTrigger value="activity">Activity</TabsTrigger>
                                                            <TabsTrigger value="balance">Balance Details</TabsTrigger>
                                                        </TabsList>
                                                        <div className="relative">
                                                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                            <Input
                                                                placeholder="Search..."
                                                                className="pl-9 w-[250px]"
                                                                value={searchQuery}
                                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                            />
                                                        </div>
                                                    </div>

                                                    <TabsContent value="positions" className="mt-0">
                                                        <div className="space-y-4">
                                                            <div className="rounded-xl border border-border bg-background dark:bg-card overflow-hidden">
                                                                <div className="grid grid-cols-6 gap-4 p-4 bg-muted/30 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                                                    <div className="col-span-2">Symbol</div>
                                                                    <div className="text-right">Qty</div>
                                                                    <div className="text-right">Price</div>
                                                                    <div className="text-right">Value</div>
                                                                    <div className="text-right">YTD</div>
                                                                </div>
                                                                <div className="divide-y divide-border/5 dark:divide-white/5 w-full">
                                                                    {account.positions
                                                                        .filter(pos =>
                                                                            pos.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                                            pos.description.toLowerCase().includes(searchQuery.toLowerCase())
                                                                        )
                                                                        .map((pos, index) => (
                                                                            <div key={`${pos.symbol}-${index}`} className="grid grid-cols-6 gap-4 p-4 text-sm hover:bg-muted/30 transition-colors">
                                                                                <div className="col-span-2">
                                                                                    <div className="font-medium">{pos.symbol}</div>
                                                                                    <div className="text-xs text-muted-foreground truncate">{pos.description}</div>
                                                                                </div>
                                                                                <div className="text-right font-mono">
                                                                                    {pos.quantity}
                                                                                </div>
                                                                                <div className="text-right font-mono">
                                                                                    {formatCurrency(pos.price)}
                                                                                </div>
                                                                                <div className="text-right font-mono font-medium">
                                                                                    {formatCurrency(pos.marketValue)}
                                                                                </div>
                                                                                <div className={cn(
                                                                                    "text-right font-mono",
                                                                                    pos.ytdPerformance !== undefined && pos.ytdPerformance >= 0 ? "text-emerald-500" : "text-destructive"
                                                                                )}>
                                                                                    {pos.ytdPerformance !== undefined
                                                                                        ? `${(pos.ytdPerformance * 100).toFixed(2)}%`
                                                                                        : 'N/A'
                                                                                    }
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    {account.positions.filter(pos => pos.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || pos.description.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                                                                        <div className="p-8 text-center text-muted-foreground">
                                                                            No positions match your search.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TabsContent>

                                                    <TabsContent value="activity" className="mt-0">
                                                        <div className="space-y-4">
                                                            <div className="rounded-xl border border-border bg-background dark:bg-card overflow-hidden">
                                                                <div className="grid grid-cols-8 gap-4 p-4 bg-muted/30 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                                                    <div className="col-span-1">Date</div>
                                                                    <div className="col-span-4">Description</div>
                                                                    <div className="col-span-1 text-right">Amount</div>
                                                                    <div className="col-span-2 text-right">Type</div>
                                                                </div>
                                                                <div className="divide-y divide-border/5 dark:divide-white/5 w-full">
                                                                    {account.activity?.filter(tx =>
                                                                        tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                                        tx.type.toLowerCase().includes(searchQuery.toLowerCase())
                                                                    )
                                                                        .map((tx, index) => (
                                                                            <div key={tx.id} className="grid grid-cols-8 gap-4 p-4 text-sm hover:bg-muted/30 transition-colors items-center">
                                                                                <div className="col-span-1 text-muted-foreground whitespace-nowrap">
                                                                                    {formatDate(new Date(tx.date))}
                                                                                </div>
                                                                                <div className="col-span-4 font-medium truncate" title={tx.description}>
                                                                                    {tx.description}
                                                                                </div>
                                                                                <div className={cn(
                                                                                    "col-span-1 text-right font-mono",
                                                                                    tx.amount > 0 ? "text-emerald-500" : ""
                                                                                )}>
                                                                                    {formatCurrency(tx.amount)}
                                                                                </div>
                                                                                <div className="col-span-2 text-right">
                                                                                    <Badge variant="outline" className="text-xs font-normal border-border/10 dark:border-white/5">
                                                                                        {tx.type}
                                                                                    </Badge>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    {(!account.activity || account.activity.length === 0 || account.activity.filter(tx => tx.description.toLowerCase().includes(searchQuery.toLowerCase()) || tx.type.toLowerCase().includes(searchQuery.toLowerCase())).length === 0) && (
                                                                        <div className="p-8 text-center text-muted-foreground">
                                                                            No activity matches your search.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TabsContent>

                                                    <TabsContent value="balance" className="mt-0">
                                                        <div className="space-y-4">
                                                            {/* Equity & Value Section */}
                                                            <div className="rounded-xl border border-border bg-background dark:bg-card overflow-hidden">
                                                                <div className="bg-muted/30 px-4 py-3 border-b border-border/50 dark:border-white/5">
                                                                    <h4 className="font-semibold text-sm">Account Equity & Value</h4>
                                                                </div>
                                                                <div className="p-4">
                                                                    <div className="grid grid-cols-2 gap-4">
                                                                        <div className="space-y-3">
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Total Equity</span>
                                                                                <span className="font-mono font-semibold">{formatCurrency(account.totalEquity)}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Liquidating Equity</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(account.totalEquity)}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Long Market Value</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(account.positions.reduce((sum, p) => p.assetClass !== 'Cash' ? sum + p.marketValue : sum, 0))}</span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="space-y-3">
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Short Market Value</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(0)}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Cash Management Balance</span>
                                                                                <span className="font-mono font-medium text-emerald-500">{formatCurrency(account.positions.reduce((sum, p) => p.assetClass === 'Cash' ? sum + p.marketValue : sum, 0))}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Credit/Debit Balance</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(0)}</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Margin Requirements Section */}
                                                            <div className="rounded-xl border border-border bg-background dark:bg-card overflow-hidden">
                                                                <div className="bg-muted/30 px-4 py-3 border-b border-border/50 dark:border-white/5">
                                                                    <h4 className="font-semibold text-sm">Margin Requirements</h4>
                                                                </div>
                                                                <div className="p-4">
                                                                    <div className="grid grid-cols-2 gap-4">
                                                                        <div className="space-y-3">
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Total House Requirement</span>
                                                                                <span className="font-mono font-semibold">{formatCurrency(account.totalEquity * 0.35)}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">House Surplus</span>
                                                                                <span className={cn("font-mono font-bold", account.excessLiquidity >= 0 ? "text-emerald-500" : "text-destructive")}>
                                                                                    {formatCurrency(account.excessLiquidity)}
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">FINRA Surplus</span>
                                                                                <span className={cn("font-mono font-bold", account.excessLiquidity >= 0 ? "text-emerald-500" : "text-destructive")}>
                                                                                    {formatCurrency(account.excessLiquidity + (account.totalEquity * 0.05))}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="space-y-3">
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Total SMA</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(Math.max(0, account.excessLiquidity * 0.5))}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Today Federal Call</span>
                                                                                <span className={cn("font-mono font-bold", account.excessLiquidity < 0 ? "text-destructive" : "")}>
                                                                                    {formatCurrency(Math.abs(Math.min(0, account.excessLiquidity)))}
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Foreign CCY House Req.</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(0)}</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Funds Availability Section */}
                                                            <div className="rounded-xl border border-border bg-background dark:bg-card overflow-hidden">
                                                                <div className="bg-muted/30 px-4 py-3 border-b border-border/50 dark:border-white/5">
                                                                    <h4 className="font-semibold text-sm">Funds Availability</h4>
                                                                </div>
                                                                <div className="p-4">
                                                                    <div className="grid grid-cols-2 gap-4">
                                                                        <div className="space-y-3">
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Funds Available to Trade</span>
                                                                                <span className={cn("font-mono font-bold", account.excessLiquidity >= 0 ? "text-emerald-500" : "text-destructive")}>
                                                                                    {formatCurrency(Math.max(0, account.excessLiquidity))}
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Funds Available to Withdraw</span>
                                                                                <span className={cn("font-mono font-bold", account.excessLiquidity >= 0 ? "text-emerald-500" : "text-destructive")}>
                                                                                    {formatCurrency(Math.max(0, account.excessLiquidity))}
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Day Trade Buying Power</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(Math.max(0, account.excessLiquidity * 4))}</span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="space-y-3">
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Funds Unavailable</span>
                                                                                <span className="font-mono font-medium">{formatCurrency(0)}</span>
                                                                            </div>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="text-sm text-muted-foreground">Funds Due</span>
                                                                                <span className={cn("font-mono font-bold", account.excessLiquidity < 0 ? "text-destructive" : "")}>
                                                                                    {formatCurrency(Math.abs(Math.min(0, account.excessLiquidity)))}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TabsContent>
                                                </Tabs>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

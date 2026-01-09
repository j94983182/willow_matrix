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
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-3xl bg-red-500/10 flex items-center justify-center text-red-500">
                        <TrendingDown className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-4xl font-bold tracking-tight">Margin Monitor</h1>

                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <Card
                        className={cn(
                            "border-border/50 shadow-sm cursor-pointer transition-all hover:border-primary/50",
                            filterStatus === 'All' ? "ring-2 ring-primary border-primary" : ""
                        )}
                        onClick={() => setFilterStatus('All')}
                    >
                        <CardContent className="p-6 flex flex-row items-center justify-between space-y-0">
                            <h3 className="tracking-tight text-lg font-medium">Total Accounts</h3>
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
                    <CardHeader>
                        <CardTitle>Account Status {filterStatus !== 'All' && <span className="text-muted-foreground font-normal ml-2 text-base">({filterStatus === 'Call' ? 'In Call' : 'At Risk'})</span>}</CardTitle>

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
                                                const marketValue = account.positions.reduce((sum, p) => p.assetClass !== 'Cash' ? sum + p.marketValue : sum, 0);
                                                const cashValue = account.totalEquity - marketValue;

                                                return (
                                                    <div className="grid grid-cols-12 gap-4 items-center w-full pr-4 text-sm">
                                                        <div className="col-span-2 font-semibold text-base flex items-center gap-2">
                                                            {account.accountNumber}
                                                        </div>

                                                        <div className="col-span-2 text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Market Value</div>
                                                            <div className="font-mono font-medium">{formatCurrency(marketValue)}</div>
                                                        </div>

                                                        <div className="col-span-2 text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Cash</div>
                                                            <div className="font-mono font-medium">{formatCurrency(cashValue)}</div>
                                                        </div>

                                                        <div className="col-span-2 text-right">
                                                            <div className="text-muted-foreground text-xs uppercase tracking-wider">Total Value</div>
                                                            <div className="font-mono font-bold">{formatCurrency(account.totalEquity)}</div>
                                                        </div>

                                                        <div className="col-span-2 text-right">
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

                                                        <div className="col-span-2 flex justify-end">
                                                            <Badge variant="outline" className={cn("text-xs font-normal", getStatusColor(account.status))}>
                                                                {account.status}
                                                            </Badge>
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
                                                                <div className="divide-y divide-border/50 w-full">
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
                                                                <div className="divide-y divide-border/50 w-full">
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
                                                                                    <Badge variant="outline" className="text-xs font-normal">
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

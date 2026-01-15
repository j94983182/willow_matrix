
'use client';

import { useState, useEffect } from 'react';
import { Search, Calendar, User, ChevronRight, ArrowLeft, ArrowUpRight, ArrowDownRight, Clock, Hash, TrendingUp } from 'lucide-react';
import { Client, searchClients, getClientDetails, getClientAccounts, getClientInteractions, Account, Interaction } from '../services/crm-service';
import { cn } from '@/lib/utils'; // Assuming cn exists, else I'll remove it or copy it. adapting standard util usage.

// Helper for classes if cn not available, but usually it is in this stack.
// If it fails I will fix it.

interface MeetingPrepCardProps {
    className?: string; // Allow external width control
}

export function MeetingPrepCard({ className }: MeetingPrepCardProps) {
    // Search State
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Client[]>([]);
    const [loadingSearch, setLoadingSearch] = useState(false);
    const [upcoming, setUpcoming] = useState<Client[]>([]);

    // Selection State
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [clientData, setClientData] = useState<{
        details: Client;
        accounts: Account[];
        interactions: Interaction[];
    } | null>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    // Filter State for Financials
    const [financialPeriod, setFinancialPeriod] = useState<'1m' | 'ytd' | '1y'>('ytd');

    // Initial Load (Upcoming)
    useEffect(() => {
        searchClients('').then(clients => setUpcoming(clients.slice(0, 3)));
    }, []);

    // Search Logic
    useEffect(() => {
        if (!query) {
            setResults([]);
            return;
        }
        const delayDebounceFn = setTimeout(() => {
            setLoadingSearch(true);
            searchClients(query).then(data => {
                setResults(data);
                setLoadingSearch(false);
            });
        }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [query]);

    // Fetch Details when client selected
    useEffect(() => {
        if (!selectedClientId) {
            setClientData(null);
            return;
        }

        setLoadingDetails(true);
        Promise.all([
            getClientDetails(selectedClientId),
            getClientAccounts(selectedClientId),
            getClientInteractions(selectedClientId)
        ]).then(([details, accounts, interactions]) => {
            if (details) {
                setClientData({ details, accounts, interactions });
            }
            setLoadingDetails(false);
        });
    }, [selectedClientId]);

    const handleBackToSearch = () => {
        setSelectedClientId(null);
        setQuery(''); // Optional: clear query or keep it? User said "keep the search bar at the top".
        // If we keep the search bar, we probably want to allow searching *while* viewing a client to switch clients?
        // "then when we look up a client, on that same card it will provide their basic information"
        // This implies the search bar stays.
    };

    const handleSelectClient = (id: string) => {
        setSelectedClientId(id);
    };

    // Helper to get return value based on period
    const getReturn = (account: Account) => {
        switch (financialPeriod) {
            case '1m': return account.mtd;
            case 'ytd': return account.ytd;
            case '1y': return account.oneYear;
            default: return account.ytd;
        }
    };

    return (
        <div className={cn("flex flex-col h-full bg-card border border-border rounded-3xl shadow-sm overflow-hidden", className)}>
            {/* Header: Search Bar */}
            <div className="p-4 border-b border-border bg-muted/20">
                <div className="relative">
                    {selectedClientId ? (
                        <button
                            onClick={handleBackToSearch}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                    ) : (
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    )}

                    <input
                        type="text"
                        placeholder="Search clients..."
                        className={cn(
                            "w-full h-10 pr-4 rounded-xl bg-background border border-border focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 transition-all text-sm outline-none",
                            selectedClientId ? "pl-10" : "pl-9"
                        )}
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            if (selectedClientId && e.target.value) {
                                // If typing while profile is open, maybe go back to search results?
                                // Or show dropdown?
                                // Let's auto-exit profile mode if they start searching again to show results
                                setSelectedClientId(null);
                            }
                        }}
                    />
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto">
                {!selectedClientId ? (
                    /* SEARCH STATE */
                    <div className="p-4 space-y-6">
                        {query ? (
                            <div className="space-y-2">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Search Results</div>
                                {loadingSearch ? (
                                    <div className="p-4 text-center text-sm text-muted-foreground">Searching...</div>
                                ) : (
                                    results.map(client => (
                                        <button
                                            key={client.id}
                                            onClick={() => handleSelectClient(client.id)}
                                            className="w-full flex items-center gap-3 p-3 rounded-lg text-left hover:bg-muted transition-colors"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center text-xs font-bold text-amber-600">
                                                {client.name.charAt(0)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="truncate font-medium">{client.name}</div>
                                                <div className="text-xs text-muted-foreground truncate">{client.employer}</div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                                        </button>
                                    ))
                                )}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 text-muted-foreground font-medium text-xs uppercase tracking-wider px-1">
                                    <Calendar className="w-3 h-3" />
                                    Today's Schedule
                                </div>
                                <div className="space-y-2">
                                    {upcoming.map((client, index) => (
                                        <button
                                            key={client.id}
                                            onClick={() => handleSelectClient(client.id)}
                                            className="w-full group flex items-start gap-3 p-3 rounded-xl border border-border bg-card hover:border-amber-500/30 hover:shadow-sm transition-all text-left"
                                        >
                                            <div className="w-10 h-10 rounded-lg bg-muted text-muted-foreground group-hover:bg-amber-50 group-hover:text-amber-600 flex items-center justify-center transition-colors shrink-0">
                                                <User className="w-5 h-5" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-semibold text-sm truncate group-hover:text-foreground">{client.name}</div>
                                                <div className="text-xs text-muted-foreground mt-0.5">
                                                    {index === 0 ? '10:00 AM' : index === 1 ? '1:30 PM' : '3:00 PM'}
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    /* CLIENT DETAILS STATE */
                    loadingDetails || !clientData ? (
                        <div className="flex items-center justify-center h-40">
                            <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="divide-y divide-border">
                            {/* Basic Info */}
                            <div className="p-5 space-y-4">
                                <div className="flex flex-col items-center text-center space-y-2">
                                    <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center text-2xl font-bold">
                                        {clientData.details.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold">{clientData.details.name}</h2>
                                        <div className="text-sm text-muted-foreground">
                                            {clientData.details.occupation} • {clientData.details.employer}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                                        {clientData.details.tags.slice(0, 3).map(tag => (
                                            <span key={tag} className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wide bg-muted border border-border/50 text-muted-foreground">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-muted/30 p-3 rounded-xl text-sm border border-border/50">
                                    <h3 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                                        <User className="w-3 h-3" />
                                        Family
                                    </h3>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        {clientData.details.family.spouse && (
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-muted-foreground">Spouse:</span>
                                                <span className="font-medium">{clientData.details.family.spouse}</span>
                                            </div>
                                        )}
                                        {clientData.details.family.children && clientData.details.family.children.length > 0 && (
                                            <div className="flex items-center gap-1.5 col-span-2">
                                                <span className="text-muted-foreground">Children:</span>
                                                <span className="font-medium">
                                                    {clientData.details.family.children.map(c => c.name).join(', ')}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Financial Snapshot */}
                            <div className="p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold flex items-center gap-2">
                                        <Hash className="w-4 h-4 text-emerald-500" />
                                        Financial Snapshot
                                    </h3>
                                    <div className="flex bg-muted rounded-lg p-0.5">
                                        {(['1m', 'ytd', '1y'] as const).map((period) => (
                                            <button
                                                key={period}
                                                onClick={() => setFinancialPeriod(period)}
                                                className={cn(
                                                    "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md transition-all",
                                                    financialPeriod === period
                                                        ? "bg-background shadow-sm text-foreground"
                                                        : "text-muted-foreground hover:text-foreground/70"
                                                )}
                                            >
                                                {period}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {clientData.accounts.slice(0, 3).map(account => {
                                        const ret = getReturn(account);
                                        return (
                                            <div key={account.id} className="group p-3 rounded-xl border border-border bg-card/50 hover:bg-muted/20 transition-colors space-y-2">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="text-sm font-medium">{account.name}</div>
                                                        <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                            <span>{account.type}</span>
                                                            <span>•</span>
                                                            <span className="font-mono">••••{account.id.slice(-4) || '1234'}</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-sm font-bold">${account.balance.toLocaleString()}</div>
                                                    </div>
                                                </div>

                                                {/* Return Bar */}
                                                <div className="flex items-center justify-between pt-1 border-t border-border/50">
                                                    <span className="text-[10px] text-muted-foreground uppercase font-medium">
                                                        {financialPeriod === '1m' ? 'MTD' : financialPeriod === 'ytd' ? 'YTD' : '1 Year'} Return
                                                    </span>
                                                    <div className={cn(
                                                        "flex items-center gap-1 text-xs font-bold",
                                                        ret >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                                                    )}>
                                                        {ret >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                                        {Math.abs(ret).toFixed(2)}%
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Recent Interactions */}
                            <div className="p-5 space-y-4">
                                <h3 className="text-sm font-semibold flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-amber-500" />
                                    Recent Interactions
                                </h3>

                                <div className="relative space-y-4 pl-2">
                                    <div className="absolute left-[5px] top-2 bottom-2 w-px bg-border"></div>
                                    {clientData.interactions.slice(0, 3).map(interaction => (
                                        <div key={interaction.id} className="relative pl-6">
                                            <div className={cn(
                                                "absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full border-2 border-background z-10",
                                                interaction.sentiment === 'Positive' ? 'bg-emerald-500' :
                                                    interaction.sentiment === 'Concerned' ? 'bg-rose-500' : 'bg-gray-400'
                                            )} />

                                            <div className="flex justify-between items-baseline mb-0.5">
                                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{interaction.type}</span>
                                                <span className="text-[10px] text-muted-foreground">{new Date(interaction.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                                            </div>
                                            <p className="text-xs text-foreground/90 leading-relaxed line-clamp-2">
                                                {interaction.summary}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

// Add these to globals or just assume they exist. 
// If there are missing utility imports, I'll need to fix them.
// 'cn' utility is imported.

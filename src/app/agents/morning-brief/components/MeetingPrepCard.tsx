'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, User, Calendar, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { searchClients, getClientDetails, getClientInteractions, Client, Interaction, Account } from '../services/crm-service';
import { cn } from '@/lib/utils';

interface MeetingPrepCardProps {
    className?: string;
    onAccountSelect?: (account: Account) => void;
    selectedAccountId?: string;
}

export function MeetingPrepCard({ className, onAccountSelect, selectedAccountId }: MeetingPrepCardProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Client[]>([]);
    const [loadingSearch, setLoadingSearch] = useState(false);
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [clientData, setClientData] = useState<{ details: Client; interactions: Interaction[]; accounts: Account[] } | null>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    // Collapsible state for each card
    const [clientDetailsExpanded, setClientDetailsExpanded] = useState(true);
    const [financialExpanded, setFinancialExpanded] = useState(true);
    const [interactionsExpanded, setInteractionsExpanded] = useState(true);
    const [documentsExpanded, setDocumentsExpanded] = useState(true);

    // Mock upcoming clients
    const upcoming = [
        { id: '1', name: 'Robert Jenkins', employer: 'Tech Corp' },
        { id: '2', name: 'Jennifer Martinez', employer: 'Finance Inc' },
        { id: '3', name: 'Michael Chen', employer: 'Startup LLC' }
    ];

    useEffect(() => {
        if (!query) {
            setResults([]);
            return;
        }

        const delayDebounceFn = setTimeout(async () => {
            setLoadingSearch(true);
            const data = await searchClients(query);
            setResults(data);
            setLoadingSearch(false);
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [query]);

    const hasAutoSelectedRef = useRef<string | null>(null);

    useEffect(() => {
        if (!selectedClientId) {
            setClientData(null);
            return;
        }

        const loadClientData = async () => {
            setLoadingDetails(true);
            const [details, interactions, accounts] = await Promise.all([
                getClientDetails(selectedClientId),
                getClientInteractions(selectedClientId),
                import('../services/crm-service').then(m => m.getClientAccounts(selectedClientId))
            ]);
            if (details) {
                setClientData({ details, interactions, accounts });
            }

            // Auto-select first account only once per client
            if (accounts.length > 0 && onAccountSelect && hasAutoSelectedRef.current !== selectedClientId) {
                hasAutoSelectedRef.current = selectedClientId;
                onAccountSelect(accounts[0]);
            }

            setLoadingDetails(false);
        };

        loadClientData();
    }, [selectedClientId]); // Removed onAccountSelect from dependencies

    const handleBackToSearch = () => {
        setSelectedClientId(null);
        setQuery('');
    };

    const handleSelectClient = (id: string) => {
        setSelectedClientId(id);
    };

    return (
        <div className={cn("flex flex-col h-full gap-4", className)}>
            {/* Card 1: Search & Client Details */}
            <div className="bg-card/50 border border-border rounded-xl shadow-sm overflow-hidden flex flex-col flex-shrink-0">
                {selectedClientId && clientData ? (
                    <>
                        {/* Header with Client Details title and Search Bar */}
                        <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border/40 dark:border-white/5">
                            <h3 className="text-sm font-semibold">Client Details</h3>

                            <div className="flex items-center gap-3">
                                {/* Search Bar on Right */}
                                <div className="relative w-[200px]">
                                    <button
                                        onClick={handleBackToSearch}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors z-10"
                                    >
                                        <ArrowLeft className="w-4 h-4" />
                                    </button>

                                    <input
                                        type="text"
                                        placeholder="Search clients..."
                                        className="w-full h-9 pl-10 pr-4 rounded-lg bg-background border border-border focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 transition-all text-sm outline-none"
                                        value={query}
                                        onChange={(e) => {
                                            setQuery(e.target.value);
                                            if (e.target.value) {
                                                setSelectedClientId(null);
                                            }
                                        }}
                                    />
                                </div>

                                <button
                                    onClick={() => setClientDetailsExpanded(!clientDetailsExpanded)}
                                    className="text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    {clientDetailsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* Client Details Content */}
                        {clientDetailsExpanded && (
                            <div className="p-5 space-y-4 border-t border-border/40 dark:border-white/5">
                                <div className="flex flex-col items-center text-center space-y-2">
                                    <div>
                                        <h2 className="text-sm font-bold">{clientData.details.name}</h2>
                                        <div className="text-sm text-muted-foreground">
                                            {clientData.details.occupation} • {clientData.details.employer}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                                        {clientData.details.tags.slice(0, 3).map(tag => {
                                            let colors = "bg-amber-500/10 text-amber-600 dark:text-amber-500";
                                            if (tag === 'High Net Worth') colors = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-500";
                                            if (tag === 'Business Owner') colors = "bg-blue-500/10 text-blue-600 dark:text-blue-500";
                                            if (tag === 'Golf') colors = "bg-green-500/10 text-green-600 dark:text-green-500";
                                            if (tag === 'Retired') colors = "bg-slate-500/10 text-slate-600 dark:text-slate-500";

                                            return (
                                                <span key={tag} className={cn("px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wide border border-transparent", colors)}>
                                                    {tag}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="bg-muted/30 p-3 rounded-xl text-sm border border-border/50 dark:border-white/5">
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
                        )}
                    </>
                ) : (
                    <>
                        {/* Header with Search Bar when no client selected */}
                        <div className="px-4 py-3 border-b border-border/40 dark:border-white/5">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                                <input
                                    type="text"
                                    placeholder="Search clients..."
                                    className="w-full h-9 pl-9 pr-4 rounded-lg bg-background border border-border focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 transition-all text-sm outline-none"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Search Results / Today's Schedule */}
                        <div className="p-4 space-y-6 max-h-[300px] overflow-y-auto">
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
                                            </button>
                                        ))
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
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
                    </>
                )}
            </div>

            {/* Card 2: Financial Snapshot */}
            {selectedClientId && clientData && (
                <div className="bg-card/50 border border-border rounded-xl shadow-sm overflow-hidden flex-shrink-0">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 dark:border-white/5">
                        <h3 className="text-sm font-semibold">Financial Snapshot</h3>
                        <button
                            onClick={() => setFinancialExpanded(!financialExpanded)}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                        >
                            {financialExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                    </div>

                    {financialExpanded && (
                        <div className="p-5 space-y-3">
                            {clientData.accounts.slice(0, 3).map(account => (
                                <div
                                    key={account.id}
                                    onClick={() => onAccountSelect?.(account)}
                                    className={cn(
                                        "group p-3 rounded-xl border bg-card/50 transition-all space-y-2 cursor-pointer relative overflow-hidden",
                                        selectedAccountId === account.id
                                            ? "border-amber-500/50 bg-amber-500/5 shadow-sm"
                                            : "border-border hover:bg-emerald-500/5 hover:border-emerald-500/50"
                                    )}
                                >
                                    {selectedAccountId === account.id && (
                                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />
                                    )}
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="text-sm font-medium">{account.name}</div>
                                            <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                <span>{account.type}</span>
                                                <span>•</span>
                                                <span className="font-mono">{account.id}</span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm font-bold">${account.balance.toLocaleString()}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Card 3: Recent Interactions */}
            {selectedClientId && clientData && (
                <div className="bg-card/50 border border-border rounded-xl shadow-sm overflow-hidden h-[300px] flex flex-col flex-shrink-0">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 dark:border-white/5 flex-shrink-0">
                        <h3 className="text-sm font-semibold">Recent Interactions</h3>
                        <button
                            onClick={() => setInteractionsExpanded(!interactionsExpanded)}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                        >
                            {interactionsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                    </div>

                    {interactionsExpanded && (
                        <div className="p-5 space-y-4 overflow-y-auto flex-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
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
                    )}
                </div>
            )}

            {/* Card 4: Documents */}
            {selectedClientId && clientData && (
                <div className="bg-card/50 border border-border rounded-xl shadow-sm overflow-hidden flex-shrink-0">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 dark:border-white/5">
                        <h3 className="text-sm font-semibold">Documents</h3>
                        <button
                            onClick={() => setDocumentsExpanded(!documentsExpanded)}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                        >
                            {documentsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                    </div>
                    {documentsExpanded && (
                        <div className="p-5 h-[150px] flex items-center justify-center text-muted-foreground text-sm">
                            {/* Blank for now */}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

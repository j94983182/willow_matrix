
import { useState, useEffect } from 'react';
import { Client, Interaction, Account, getClientAccounts, getClientInteractions } from '../services/crm-service';
import { Phone, Mail, MapPin, TrendingUp, TrendingDown, DollarSign, Brain, FileText, Activity } from 'lucide-react';

interface BriefDashboardProps {
    client: Client;
}

export function BriefDashboard({ client }: BriefDashboardProps) {
    const [interactions, setInteractions] = useState<Interaction[]>([]);
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

    const getTagColor = (tag: string) => {
        const lowerTag = tag.toLowerCase();
        if (lowerTag.includes('high net worth') || lowerTag.includes('vip')) return "border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400";
        if (lowerTag.includes('prospect') || lowerTag.includes('gold')) return "border-yellow-200 bg-yellow-100 text-yellow-700 dark:border-yellow-500/20 dark:bg-yellow-500/10 dark:text-yellow-400";
        if (lowerTag.includes('client') || lowerTag.includes('golf')) return "border-teal-200 bg-teal-100 text-teal-700 dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-400";
        if (lowerTag.includes('lead') || lowerTag.includes('medical')) return "border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400";
        if (lowerTag.includes('referral') || lowerTag.includes('accumulator')) return "border-purple-200 bg-purple-100 text-purple-700 dark:border-purple-500/20 dark:bg-purple-500/10 dark:text-purple-400";
        if (lowerTag.includes('family') || lowerTag.includes('philanthropist')) return "border-pink-200 bg-pink-100 text-pink-700 dark:border-pink-500/20 dark:bg-pink-500/10 dark:text-pink-400";
        if (lowerTag.includes('business') || lowerTag.includes('owner')) return "border-indigo-200 bg-indigo-100 text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400";
        if (lowerTag.includes('friend') || lowerTag.includes('crypto')) return "border-orange-200 bg-orange-100 text-orange-700 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400";
        if (lowerTag.includes('vendor')) return "border-red-200 bg-red-100 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400";
        if (lowerTag.includes('partner')) return "border-cyan-200 bg-cyan-100 text-cyan-700 dark:border-cyan-500/20 dark:bg-cyan-500/10 dark:text-cyan-400";
        if (lowerTag.includes('investor') || lowerTag.includes('tech')) return "border-violet-200 bg-violet-100 text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-400";
        if (lowerTag.includes('retiree')) return "border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400";
        return "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-400";
    };

    useEffect(() => {
        setLoading(true);
        Promise.all([
            getClientInteractions(client.id),
            getClientAccounts(client.id)
        ]).then(([ints, accs]) => {
            setInteractions(ints);
            setAccounts(accs);
            setLoading(false);
        });
    }, [client.id]);

    // Calculate totals for AI insights (remains constant regardless of filter)
    const totalCash = accounts.reduce((sum, acc) => sum + acc.cash, 0);

    const activeAccount = selectedAccountId ? accounts.find(a => a.id === selectedAccountId) : null;

    // Derived Metrics
    const displayMetrics = activeAccount ? {
        netWorth: activeAccount.balance,
        ytd: activeAccount.ytd,
        cash: activeAccount.cash,
        oneYear: activeAccount.oneYear,
        qtd: activeAccount.qtd,
        mtd: activeAccount.mtd
    } : {
        // Aggregate / Weighted Average for "All"
        netWorth: accounts.reduce((sum, acc) => sum + acc.balance, 0),
        ytd: client.ytdReturn, // Use client-level YTD as default aggregate
        cash: accounts.reduce((sum, acc) => sum + acc.cash, 0),
        // Simple placeholders for aggregates if not provided, or logic to calculate weighted avg
        oneYear: accounts.length ? (accounts.reduce((sum, acc) => sum + (acc.oneYear * acc.balance), 0) / accounts.reduce((sum, acc) => sum + acc.balance, 0)) : 0,
        qtd: accounts.length ? (accounts.reduce((sum, acc) => sum + (acc.qtd * acc.balance), 0) / accounts.reduce((sum, acc) => sum + acc.balance, 0)) : 0,
        mtd: accounts.length ? (accounts.reduce((sum, acc) => sum + (acc.mtd * acc.balance), 0) / accounts.reduce((sum, acc) => sum + acc.balance, 0)) : 0,
    };

    return (
        <div className="space-y-6 h-full overflow-y-auto pr-2 animate-in fade-in duration-300">
            {/* Top Row: Profile & AI Summary */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                {/* Profile Card */}
                <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
                    <div className="flex items-start gap-5">
                        <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 text-2xl font-bold shrink-0">
                            {client.name.charAt(0)}
                        </div>
                        <div className="flex-1 space-y-3">
                            <div>
                                <h1 className="text-2xl font-bold">{client.name}</h1>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {client.tags.map(tag => (
                                        <span key={tag} className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wide border ${getTagColor(tag)}`}>
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                                <div>
                                    <span className="text-muted-foreground block text-xs">Occupation</span>
                                    {client.occupation}
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">Employer</span>
                                    {client.employer}
                                </div>
                                <div className="col-span-2 pt-2 mt-2 border-t border-white/5">
                                    <span className="text-muted-foreground block text-xs mb-1">Family Details</span>
                                    <div className="flex gap-4">
                                        {client.family.spouse && <span>❤️ {client.family.spouse}</span>}
                                        {client.family.children && (
                                            <span>👶 {client.family.children.map(c => c.name).join(', ')}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* AI Brief Card */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between">
                    <div className="absolute -top-4 -right-4 opacity-[0.08]">
                        <Brain className="w-32 h-32 text-indigo-500" />
                    </div>

                    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold mb-4">
                        AI Meeting Prep
                    </div>

                    <div className="space-y-3 relative z-10">
                        <div className="bg-white/60 dark:bg-black/20 p-3 rounded-xl text-sm backdrop-blur-sm shadow-sm border border-indigo-100/50 dark:border-indigo-500/10">
                            <span className="font-bold text-indigo-700 dark:text-indigo-300 text-xs uppercase tracking-wide block mb-1">📢 Key Topic</span>
                            Discuss the recent drop in Tech stocks; their portfolio has 25% exposure.
                        </div>
                        <div className="bg-white/60 dark:bg-black/20 p-3 rounded-xl text-sm backdrop-blur-sm shadow-sm border border-indigo-100/50 dark:border-indigo-500/10">
                            <span className="font-bold text-indigo-700 dark:text-indigo-300 text-xs uppercase tracking-wide block mb-1">💡 Opportunity</span>
                            They have ${(totalCash / 1000).toFixed(0)}k in cash that could be deployed into the new bond fund.
                        </div>
                    </div>
                </div>
            </div>

            {/* Second Row: Finanicals & History */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                {/* Financial Overview */}
                <div className="bg-card border border-border rounded-3xl p-6">
                    <h2 className="text-lg font-semibold mb-5 flex items-center gap-2">
                        Financial Snapshot
                    </h2>

                    <div className="flex gap-4 mb-6">
                        <div className="flex-1 flex items-center justify-between p-4 bg-zinc-50 dark:bg-muted/30 rounded-2xl border border-white/5">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Net Worth</div>
                            <div className="text-xl font-bold tracking-tight">${(displayMetrics.netWorth / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="flex-1 flex items-center justify-between p-4 bg-zinc-50 dark:bg-muted/30 rounded-2xl border border-white/5">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">YTD</div>
                            <div className={`text-xl font-bold tracking-tight ${displayMetrics.ytd >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {displayMetrics.ytd > 0 ? '+' : ''}{displayMetrics.ytd.toFixed(1)}%
                            </div>
                        </div>
                        <div className="flex-1 flex items-center justify-between p-4 bg-zinc-50 dark:bg-muted/30 rounded-2xl border border-white/5">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Cash</div>
                            <div className="text-xl font-bold tracking-tight">${(displayMetrics.cash / 1000).toFixed(0)}k</div>
                        </div>
                    </div>

                    <div className="flex gap-4 mb-6">
                        <div className="flex-1 flex items-center justify-between p-4 bg-zinc-50 dark:bg-muted/30 rounded-2xl border border-white/5">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">1 Year</div>
                            <div className={`text-xl font-bold tracking-tight ${displayMetrics.oneYear >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {displayMetrics.oneYear > 0 ? '+' : ''}{displayMetrics.oneYear.toFixed(1)}%
                            </div>
                        </div>
                        <div className="flex-1 flex items-center justify-between p-4 bg-zinc-50 dark:bg-muted/30 rounded-2xl border border-white/5">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">QTD</div>
                            <div className={`text-xl font-bold tracking-tight ${displayMetrics.qtd >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {displayMetrics.qtd > 0 ? '+' : ''}{displayMetrics.qtd.toFixed(1)}%
                            </div>
                        </div>
                        <div className="flex-1 flex items-center justify-between p-4 bg-zinc-50 dark:bg-muted/30 rounded-2xl border border-white/5">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">MTD</div>
                            <div className={`text-xl font-bold tracking-tight ${displayMetrics.mtd >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {displayMetrics.mtd > 0 ? '+' : ''}{displayMetrics.mtd.toFixed(1)}%
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        {accounts.map(acc => (
                            <div
                                key={acc.id}
                                onClick={() => setSelectedAccountId(selectedAccountId === acc.id ? null : acc.id)}
                                className={`group flex items-center justify-between p-3 -mx-2 rounded-xl transition-all cursor-pointer ${selectedAccountId === acc.id ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted/50 border border-transparent'}`}
                            >
                                <div>
                                    <div className={`font-medium text-sm ${selectedAccountId === acc.id ? 'text-primary' : 'group-hover:text-foreground'}`}>{acc.name}</div>
                                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{acc.type}</div>
                                </div>
                                <div className="text-right">
                                    <div className="font-semibold text-sm">${acc.balance.toLocaleString()}</div>
                                    <div className={`text-[10px] font-medium ${acc.dayChange >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                        {acc.dayChange >= 0 ? '+' : ''}{acc.dayChangePercent}%
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Interaction Log */}
                <div className="bg-card border border-border rounded-3xl p-6">
                    <h2 className="text-lg font-semibold mb-5 flex items-center gap-2">
                        Recent Interactions
                    </h2>
                    <div className="space-y-6 relative ml-2">
                        <div className="absolute left-0top-2 bottom-2 w-px bg-border/60 left-[7px]"></div>
                        {interactions.map(interaction => (
                            <div key={interaction.id} className="relative pl-6">
                                <div className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-[3px] border-background z-10 ${interaction.sentiment === 'Positive' ? 'bg-emerald-500' :
                                    interaction.sentiment === 'Concerned' ? 'bg-rose-500' : 'bg-gray-400'
                                    }`} />

                                <div className="flex justify-between items-baseline mb-1">
                                    <span className="text-xs font-semibold text-muted-foreground">{new Date(interaction.date).toLocaleDateString()}</span>
                                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-muted rounded-md text-foreground/70">{interaction.type}</span>
                                </div>
                                <p className="text-sm text-foreground/80 leading-relaxed italic">
                                    "{interaction.summary}"
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </div>
    );
}

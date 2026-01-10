
import { useState, useEffect } from 'react';
import { Search, Calendar, User, ChevronRight } from 'lucide-react';
import { Client, searchClients } from '../services/crm-service';

interface ClientSearchProps {
    onSelectClient: (client: Client) => void;
    activeClientId?: string;
}

export function ClientSearch({ onSelectClient, activeClientId }: ClientSearchProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Client[]>([]);
    const [loading, setLoading] = useState(false);
    const [upcoming, setUpcoming] = useState<Client[]>([]);

    useEffect(() => {
        searchClients('').then(clients => setUpcoming(clients.slice(0, 3)));
    }, []);

    useEffect(() => {
        if (!query) {
            setResults([]);
            return;
        }
        const delayDebounceFn = setTimeout(() => {
            setLoading(true);
            searchClients(query).then(data => {
                setResults(data);
                setLoading(false);
            });
        }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [query]);

    return (
        <div className="space-y-6 h-full flex flex-col">
            <div className="space-y-1 px-1">
                <h2 className="text-xl font-bold tracking-tight">Morning Brief</h2>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                    type="text"
                    placeholder="Search clients..."
                    className="w-full h-10 pl-9 pr-4 rounded-xl bg-muted/50 border border-transparent focus:bg-background focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 transition-all text-sm outline-none"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                {/* Search Results */}
                {query && (
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Search Results</div>
                        {loading ? (
                            <div className="p-4 text-center text-sm text-muted-foreground">Searching...</div>
                        ) : (
                            results.map(client => (
                                <button
                                    key={client.id}
                                    onClick={() => onSelectClient(client)}
                                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all ${activeClientId === client.id
                                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium'
                                        : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${activeClientId === client.id ? 'bg-amber-500/20' : 'bg-muted'
                                        }`}>
                                        {client.name.charAt(0)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="truncate">{client.name}</div>
                                        <div className="text-xs opacity-70 truncate">{client.employer}</div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}

                {/* Upcoming List */}
                {!query && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-muted-foreground font-medium text-xs uppercase tracking-wider px-1">
                            <Calendar className="w-3 h-3" />
                            Today's Schedule
                        </div>

                        <div className="space-y-2">
                            {upcoming.map((client, index) => (
                                <button
                                    key={client.id}
                                    onClick={() => onSelectClient(client)}
                                    className={`w-full group flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${activeClientId === client.id
                                        ? 'bg-card border-amber-500/50 shadow-sm ring-1 ring-amber-500/10'
                                        : 'bg-card border-border hover:border-amber-500/30 hover:shadow-md'
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors shrink-0 ${activeClientId === client.id ? 'bg-amber-500 text-white' : 'bg-muted text-muted-foreground group-hover:text-amber-600 group-hover:bg-amber-50'
                                        }`}>
                                        <User className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className={`font-semibold text-sm truncate ${activeClientId === client.id ? 'text-amber-700 dark:text-amber-400' : 'group-hover:text-foreground'}`}>
                                            {client.name}
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-0.5">
                                            {index === 0 ? '10:00 AM' : index === 1 ? '1:30 PM' : '3:00 PM'}
                                        </div>
                                        <div className="text-xs text-muted-foreground/80 mt-0.5 truncate">
                                            {index === 0 ? 'Portfolio Review' : 'Intro Call'}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

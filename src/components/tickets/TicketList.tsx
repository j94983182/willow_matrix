import { Ticket } from "@/types/ticket";
import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { Search, Inbox, Filter, Timer, TimerOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

interface TicketListProps {
    tickets: Ticket[];
    selectedTicketId?: string;
    onSelectTicket: (ticket: Ticket) => void;
    title: string;
    headerActions?: React.ReactNode;
}

export function TicketList({ tickets, selectedTicketId, onSelectTicket, title, headerActions }: TicketListProps) {
    const [searchQuery, setSearchQuery] = useState("");

    const filteredTickets = tickets.filter(t => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            t.title.toLowerCase().includes(query) ||
            (t.clientName && t.clientName.toLowerCase().includes(query)) ||
            t.id.toLowerCase().includes(query) ||
            (t.description && t.description.toLowerCase().includes(query))
        );
    });

    const sortedTickets = [...filteredTickets].sort((a, b) => {
        if (a.timerExpired && !b.timerExpired) return -1;
        if (!a.timerExpired && b.timerExpired) return 1;
        return 0; // Maintain existing order for others
    });

    const getPriorityStyles = (priority: string) => {
        switch (priority) {
            case 'Low': return 'text-green-600 dark:text-green-400';
            case 'Medium': return 'text-yellow-600 dark:text-yellow-400';
            case 'High': return 'text-red-600 dark:text-red-400';
            default: return 'text-muted-foreground';
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Open': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
            case 'Awaiting Input': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';
            case 'Action Required': return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
            case 'Completed': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'Closed': return 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20';
            default: return 'bg-muted text-muted-foreground';
        }
    };

    return (
        <div className="h-full flex flex-col bg-card/10">
            <div className="p-4 space-y-4 border-b border-white/5 bg-card/30 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            {title} ({tickets.length})
                        </h3>
                    </div>
                    {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
                </div>
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input
                        placeholder="Quick search..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 h-9 bg-background/50 border-white/5 focus-visible:ring-1 focus-visible:ring-primary/20"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <div className="p-3 space-y-2">
                    <AnimatePresence mode="popLayout">
                        {sortedTickets.length > 0 ? (
                            sortedTickets.map((ticket, idx) => (
                                <motion.div
                                    key={ticket.id}
                                    layout
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{
                                        opacity: 1,
                                        x: 0
                                    }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{
                                        duration: 0.2,
                                        delay: idx * 0.03
                                    }}
                                    onClick={() => onSelectTicket(ticket)}
                                    className={cn(
                                        "group cursor-pointer rounded-xl border p-4 transition-all duration-300 relative overflow-hidden pl-5",
                                        "bg-background/80 border-white/5 hover:border-white/10 hover:bg-accent/30 hover:shadow-sm"
                                    )}
                                >
                                    {/* Selected Indicator */}
                                    <div className={cn(
                                        "absolute left-0 top-0 bottom-0 w-[4px] transition-all duration-300",
                                        selectedTicketId === ticket.id ? "bg-emerald-500" : "bg-transparent",
                                        ticket.timerExpired && "bg-red-500 animate-[pulse_3s_ease-in-out_infinite] shadow-[2px_0_10px_rgba(239,68,68,0.4)]"
                                    )} />

                                    <div className="flex justify-between items-start gap-3 mb-2">
                                        <div className="flex flex-col gap-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-mono font-bold text-muted-foreground/90 uppercase tracking-tight">
                                                    {ticket.id}
                                                </span>
                                                {(ticket.timerEndsAt || ticket.timerExpired) && (
                                                    <TicketTimer
                                                        targetDate={ticket.timerEndsAt}
                                                        isExpired={ticket.timerExpired}
                                                    />
                                                )}
                                            </div>
                                            <h4 className="font-semibold text-sm leading-tight transition-colors truncate text-foreground group-hover:text-primary/80">
                                                {ticket.title}
                                            </h4>
                                        </div>
                                        <span className="text-xs font-medium text-muted-foreground whitespace-nowrap pt-0.5">
                                            {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="text-xs text-muted-foreground truncate font-medium">
                                            {ticket.clientName || "No Client Assigned"}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 mt-auto">
                                        <div className="flex items-center gap-1.5 overflow-hidden">
                                            <Badge variant="outline" className={cn(
                                                "text-[9px] font-bold h-5 px-1.5 whitespace-nowrap",
                                                getStatusStyles(ticket.status)
                                            )}>
                                                {ticket.status}
                                            </Badge>

                                            {ticket.transferHistory.length > 0 && (
                                                <div className="flex items-center" title={`Transferred from ${ticket.transferHistory[ticket.transferHistory.length - 1].from}`}>
                                                    <Badge variant="secondary" className="text-[9px] h-5 px-1.5 bg-amber-500/10 text-amber-600 border-amber-500/20">
                                                        TRF
                                                    </Badge>
                                                </div>
                                            )}

                                            {ticket.timerExpired && (
                                                <Timer className="h-4 w-4 text-red-400 animate-[pulse_3s_ease-in-out_infinite] ml-0.5" />
                                            )}
                                        </div>

                                        <div className={cn(
                                            "text-[10px] font-bold uppercase tracking-wider",
                                            getPriorityStyles(ticket.priority || "")
                                        )}>
                                            {ticket.priority}
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        ) : (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex flex-col items-center justify-center py-12 px-4 text-center"
                            >
                                <div className="h-12 w-12 rounded-full bg-muted/20 flex items-center justify-center mb-3">
                                    <Search className="h-6 w-6 text-muted-foreground/30" />
                                </div>
                                <h4 className="text-sm font-semibold text-foreground/80 mb-1">No matches found</h4>
                                <p className="text-xs text-muted-foreground max-w-[180px]">Try adjusting your search to find what you're looking for.</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

function TicketTimer({ targetDate, isExpired }: { targetDate?: string, isExpired?: boolean }) {
    const [timeLeft, setTimeLeft] = useState<string | null>(null);

    useEffect(() => {
        if (!targetDate && !isExpired) {
            setTimeLeft(null);
            return;
        }

        if (isExpired) {
            setTimeLeft("Expired");
            return;
        }

        const interval = setInterval(() => {
            const now = Date.now();
            const end = new Date(targetDate!).getTime();
            const diff = Math.ceil((end - now) / 1000);

            if (diff <= 0) {
                setTimeLeft("Expired");
                clearInterval(interval);
            } else {
                const mins = Math.floor(diff / 60);
                const secs = diff % 60;
                setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [targetDate, isExpired]);

    if (!timeLeft && !isExpired) return null;

    const isLapsed = timeLeft === "Expired" || isExpired;

    return (
        <div className={cn(
            "flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold tracking-tight transition-colors",
            isLapsed
                ? "bg-red-500/10 text-red-500 border border-red-500/20"
                : "bg-red-500/10 text-red-500 border border-red-500/20"
        )}>
            {isLapsed ? (
                <TimerOff className="h-3 w-3 animate-[pulse_3s_ease-in-out_infinite]" />
            ) : (
                <Timer className="h-3 w-3" />
            )}
            <span className={cn(isLapsed && "animate-[pulse_3s_ease-in-out_infinite]")}>
                {timeLeft || "0:00"}
            </span>
        </div>
    );
}

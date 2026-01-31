import { Ticket } from "@/types/ticket";
import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { Search, Inbox, Filter, Timer, TimerOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

interface TicketListProps {
    tickets: Ticket[];
    selectedTicketId?: string;
    onSelectTicket: (ticket: Ticket) => void;
    title: string;
    headerActions?: React.ReactNode;
}

const STATUS_COLORS: Record<string, string> = {
    'Awaiting Input': 'bg-purple-600',
    'Action Required': 'bg-rose-600',
    'Completed': 'bg-emerald-600',
    'Closed': 'bg-zinc-500',
};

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
        return 0;
    });

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Awaiting Input': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';
            case 'Action Required': return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
            case 'Completed': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'Closed': return 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20';
            default: return 'bg-muted text-muted-foreground';
        }
    };

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 pt-3 pb-2">
                <div className="flex items-center justify-between gap-3 mb-2">
                    {headerActions && <div className="shrink-0">{headerActions}</div>}
                </div>
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60" />
                    <input
                        placeholder="Search tickets..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted/50 rounded-lg outline-none border border-transparent focus:border-primary/30 focus:bg-muted/80 transition-all placeholder:text-muted-foreground/40"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                <AnimatePresence mode="popLayout">
                    {sortedTickets.length > 0 ? (
                        sortedTickets.map((ticket, idx) => {
                            const isSelected = selectedTicketId === ticket.id;
                            const isUnread = ticket.status === 'Awaiting Input' && !ticket.wasRead;

                            return (
                                <motion.div
                                    key={ticket.id}
                                    layout
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ duration: 0.15, delay: idx * 0.02 }}
                                    onClick={() => onSelectTicket(ticket)}
                                    className={cn(
                                        "relative px-4 py-3 cursor-pointer transition-all duration-100 border-l-[3px]",
                                        isSelected
                                            ? "bg-primary/8 border-l-emerald-500"
                                            : "border-l-transparent hover:bg-muted/40",
                                        !isUnread && !ticket.timerExpired && "opacity-80"
                                    )}
                                >
                                    <div className="flex gap-3">
                                        {/* Status dot avatar */}
                                        <div className={cn(
                                            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                                            STATUS_COLORS[ticket.status] || 'bg-muted'
                                        )}>
                                            <span className="text-[10px] font-bold text-white leading-none">
                                                {ticket.id.split('-')[0]}
                                            </span>
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2 mb-0.5">
                                                <span className={cn(
                                                    "text-sm truncate",
                                                    isUnread || ticket.timerExpired ? "font-semibold text-foreground" : "text-foreground/80"
                                                )}>
                                                    {ticket.clientName || "No Client"}
                                                </span>
                                                <span className="text-[11px] text-muted-foreground/60 whitespace-nowrap shrink-0">
                                                    {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5 mb-0.5">
                                                {ticket.timerExpired && <span className="text-red-500 text-[10px]">!</span>}
                                                <span className={cn(
                                                    "text-[13px] truncate",
                                                    isUnread || ticket.timerExpired ? "font-medium text-foreground" : "text-foreground/70"
                                                )}>
                                                    {ticket.title}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-1.5">
                                                <p className="text-xs text-muted-foreground/50 truncate leading-relaxed">
                                                    {ticket.id}
                                                </p>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    {(ticket.timerEndsAt || ticket.timerExpired) && (
                                                        <TicketTimer
                                                            targetDate={ticket.timerEndsAt}
                                                            isExpired={ticket.timerExpired}
                                                        />
                                                    )}
                                                    {ticket.transferHistory.length > 0 && (
                                                        <Badge variant="secondary" className="text-[9px] h-5 px-1.5 bg-amber-500/10 text-amber-600 border-amber-500/20">
                                                            Transfer
                                                        </Badge>
                                                    )}
                                                    <Badge variant="outline" className={cn(
                                                        "text-[9px] font-bold h-5 px-1.5 whitespace-nowrap",
                                                        getStatusStyles(ticket.status)
                                                    )}>
                                                        {ticket.status}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Unread indicator */}
                                    {isUnread && (
                                        <div className="absolute left-[13px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
                                    )}
                                </motion.div>
                            );
                        })
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center py-12 px-4 text-center"
                        >
                            <Inbox className="w-10 h-10 mb-3 opacity-40 text-muted-foreground/60" />
                            <p className="text-sm text-muted-foreground/60">{searchQuery ? 'No results found' : 'No tickets'}</p>
                        </motion.div>
                    )}
                </AnimatePresence>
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

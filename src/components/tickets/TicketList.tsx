import { Ticket } from "@/types/ticket";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface TicketListProps {
    tickets: Ticket[];
    selectedTicketId?: string;
    onSelectTicket: (ticket: Ticket) => void;
    title: string;
}

export function TicketList({ tickets, selectedTicketId, onSelectTicket, title }: TicketListProps) {
    const [priorityFilter, setPriorityFilter] = useState<'All' | 'Low' | 'Medium' | 'High'>('All');

    const filteredTickets = tickets.filter(t => {
        if (priorityFilter === 'All') return true;
        return t.priority === priorityFilter;
    });


    return (
        <div className="h-full flex flex-col">
            <div className="p-4 flex items-center justify-between">
                <h3 className="font-semibold text-lg">{title} <span className="text-muted-foreground text-sm ml-2">({tickets.length})</span></h3>
                <div className="flex gap-1">
                    {(['All', 'Low', 'Medium', 'High'] as const).map((p) => (
                        <button
                            key={p}
                            onClick={(e) => { e.stopPropagation(); setPriorityFilter(current => current === p ? 'All' : p); }}
                            className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full border transition-colors",
                                priorityFilter === p
                                    ? p === 'High' ? "bg-red-500 text-white border-red-500"
                                        : p === 'Medium' ? "bg-yellow-500 text-white border-yellow-500"
                                            : p === 'Low' ? "bg-green-500 text-white border-green-500"
                                                : "bg-primary text-primary-foreground border-primary font-medium" // Style for All
                                    : "bg-transparent text-muted-foreground border-border hover:bg-accent"
                            )}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {filteredTickets.map((ticket) => (
                    <div
                        key={ticket.id}
                        onClick={() => onSelectTicket(ticket)}
                        className={cn(
                            "cursor-pointer rounded-lg border p-3 hover:bg-accent transition-colors text-left",
                            selectedTicketId === ticket.id ? "bg-accent border-primary/10 shadow-md" : "bg-background dark:border-white/10 border-border/10 shadow-sm"
                        )}
                    >
                        <div className="flex justify-between items-start mb-1">
                            <span className="font-medium truncate pr-2">{ticket.title}</span>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                            </span>
                        </div>
                        <div className="text-sm text-muted-foreground mb-2 truncate">
                            {ticket.clientName}
                        </div>

                        {/* Badges */}
                        <div className="flex gap-1 flex-wrap">
                            {ticket.transferHistory.length > 0 && ticket.assignedTeam === 'Operations' && (
                                <Badge variant="secondary" className="text-[10px] h-5 px-1 bg-purple-500/10 text-purple-500 hover:bg-purple-500/20">
                                    Incoming: {ticket.transferHistory[ticket.transferHistory.length - 1].from}
                                </Badge>
                            )}
                            {ticket.status === 'Pending' ? (
                                <Badge variant="secondary" className="text-[10px] h-5 px-1 bg-blue-500/10 text-blue-500 hover:bg-blue-500/20">
                                    {ticket.status}
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="text-[10px] h-5 px-1">{ticket.status}</Badge>
                            )}

                            {/* Priority Badge */}
                            <Badge variant="secondary" className={cn(
                                "text-[10px] h-5 px-1",
                                ticket.priority === 'High' && "bg-red-500/10 text-red-500 hover:bg-red-500/20",
                                ticket.priority === 'Medium' && "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20",
                                ticket.priority === 'Low' && "bg-green-500/10 text-green-500 hover:bg-green-500/20"
                            )}>
                                {ticket.priority}
                            </Badge>
                        </div>
                    </div>
                ))}
                {filteredTickets.length === 0 && (
                    <div className="p-4 text-center text-muted-foreground text-sm">
                        No tickets match filter.
                    </div>
                )}
            </div>
        </div>
    );
}

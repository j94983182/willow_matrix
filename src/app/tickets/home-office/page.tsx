"use client";

import { useState, useEffect, useMemo, useCallback, useRef, memo, startTransition } from "react";
import { Ticket, Team } from "@/types/ticket";
import { useTicket } from "@/contexts/ticket-context";
import { TicketList } from "@/components/tickets/TicketList";
import { TicketDetailPanel } from "@/components/tickets/TicketDetailPanel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ChevronDown, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function TicketingPage() {
    const { tickets, setTickets } = useTicket();
    const [selectedTicketId, setSelectedTicketId] = useState<string | undefined>(undefined);
    const [activeTab, setActiveTab] = useState("my-queue");
    const [selectedTeam, setSelectedTeam] = useState<Team>("Advisor Services");
    const [activitySearch, setActivitySearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'completed' | 'closed'>('all');
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);


    // Filter tickets based on Selected Team (memoized to prevent infinite re-render loops)
    const myQueue = useMemo(() => tickets.filter(t => t.assignedTeam === selectedTeam && t.owner === "You" && ["Awaiting Input", "Action Required"].includes(t.status)), [tickets, selectedTeam]);

    const unassignedItems = useMemo(() => tickets.filter(t => t.assignedTeam === selectedTeam && (t.owner === "N/A" || !t.owner)), [tickets, selectedTeam]);

    const openTickets = useMemo(() => tickets.filter(t => t.assignedTeam === selectedTeam && (t.status === "Awaiting Input" || t.status === "Action Required")), [tickets, selectedTeam]);
    const completedTickets = useMemo(() => tickets.filter(t => t.assignedTeam === selectedTeam && t.status === "Completed"), [tickets, selectedTeam]);
    const closedTickets = useMemo(() => tickets.filter(t => t.assignedTeam === selectedTeam && t.status === "Closed"), [tickets, selectedTeam]);

    // All tickets for the selected team
    const allStatusTickets = useMemo(() => tickets.filter(t => {
        if (t.assignedTeam !== selectedTeam) return false;

        const isIncluded = ["Awaiting Input", "Action Required", "Completed", "Closed"].includes(t.status);
        if (!isIncluded) return false;

        if (statusFilter === 'all') return true;
        if (statusFilter === 'open') return ["Awaiting Input", "Action Required"].includes(t.status);
        if (statusFilter === 'completed') return t.status === "Completed";
        if (statusFilter === 'closed') return t.status === "Closed";

        return true;
    }), [tickets, selectedTeam, statusFilter]);

    // Auto-select top unassigned item when team changes
    useEffect(() => {

        const teamUnassigned = tickets.filter(t => t.assignedTeam === selectedTeam && (t.owner === "N/A" || !t.owner));
        if (teamUnassigned.length > 0) {
            setSelectedTicketId(teamUnassigned[0].id);
        } else {
            setSelectedTicketId(undefined);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedTeam]);

    // Fix stale selection when switching tabs only — NOT on list content changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {

        let currentList: Ticket[] = [];
        switch (activeTab) {
            case 'my-queue': currentList = myQueue; break;
            case 'watchlist': currentList = unassignedItems; break;
            case 'all_status': currentList = allStatusTickets; break;
        }

        if (selectedTicketId && !currentList.find(t => t.id === selectedTicketId)) {
            setSelectedTicketId(currentList.length > 0 ? currentList[0].id : undefined);
        } else if (!selectedTicketId && currentList.length > 0) {
            setSelectedTicketId(currentList[0].id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    // Mark as read when selected (only trigger on selection change, not on every tickets change)
    useEffect(() => {

        if (!selectedTicketId) return;
        setTickets(prev => {
            const ticket = prev.find(t => t.id === selectedTicketId);
            if (ticket && ticket.status === 'Awaiting Input' && !ticket.wasRead) {
                return prev.map(t => t.id === selectedTicketId ? { ...t, wasRead: true } : t);
            }
            return prev; // Return same reference if no change — prevents re-render
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedTicketId]);

    // Aggregate all activities for the selected team
    const allActivities = useMemo(() => tickets
        .filter(t => t.assignedTeam === selectedTeam)
        .flatMap(t =>
            (t.activityLog || []).map(a => ({
                ...a,
                ticketTitle: t.title,
                ticketId: t.id
            }))
        )
        .filter(a => {
            if (!activitySearch) return true;
            const searchLower = activitySearch.toLowerCase();
            return (
                a.message.toLowerCase().includes(searchLower) ||
                a.author.toLowerCase().includes(searchLower) ||
                a.ticketTitle.toLowerCase().includes(searchLower)
            );
        })
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()), [tickets, selectedTeam, activitySearch]);

    const selectedTicket = useMemo(() => tickets.find(t => t.id === selectedTicketId), [tickets, selectedTicketId]);

    // Ref for selectedTeam so callbacks don't need it as a dependency
    const selectedTeamRef = useRef(selectedTeam);
    selectedTeamRef.current = selectedTeam;

    // Helper to generate IDs based on Team
    const generateTicketId = (team: Team) => {
        const prefixMap: Record<Team, string> = {
            "Advisor Services": "ASH",
            "Operations": "OPS",
            "Compliance": "CMP",
            "Principal Review Desk": "PRD",
            "Asset Movement": "AM",
            "Direct Business": "DB",
            "Alternative Investments": "AI",
            "Unassigned": "UNK"
        };
        const prefix = prefixMap[team] || "TKT";
        return `${prefix}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    };

    // Helper: select the next ticket in the current list after removing one
    const selectNextTicket = useCallback((ticketId: string) => {
        let currentList: Ticket[] = [];
        switch (activeTab) {
            case 'my-queue': currentList = myQueue; break;
            case 'watchlist': currentList = unassignedItems; break;
            case 'all_status': currentList = allStatusTickets; break;
        }
        const idx = currentList.findIndex(t => t.id === ticketId);
        const next = currentList[idx + 1] || currentList[idx - 1];
        setSelectedTicketId(prev => prev === ticketId ? (next?.id) : prev);
    }, [activeTab, myQueue, unassignedItems, allStatusTickets]);

    const handleTransfer = useCallback((ticketId: string, toTeam: Team, reason: string) => {

        selectNextTicket(ticketId);
        startTransition(() => setTickets(prev => {
            const oldTicket = prev.find(t => t.id === ticketId);
            if (!oldTicket) return prev;

            // 1. Create New Ticket
            const newId = generateTicketId(toTeam);
            const newTicket: Ticket = {
                ...oldTicket,
                id: newId,
                assignedTeam: toTeam,
                owner: "N/A", // Reset owner
                status: "Action Required", // Reset status
                transferHistory: [
                    ...oldTicket.transferHistory,
                    { from: oldTicket.assignedTeam, to: toTeam, timestamp: new Date().toISOString(), reason }
                ],
                activityLog: [
                    ...(oldTicket.activityLog || []),
                    {
                        id: Math.random().toString(36).substr(2, 9),
                        author: "System",
                        message: `Transferred from ${oldTicket.assignedTeam} (Previous ID: ${oldTicket.id})`,
                        timestamp: new Date().toISOString(),
                        type: "transfer" as const
                    }
                ]
            };


            // 2. Update Old Ticket (Mark as closed/transferred)
            const updatedOldTicket = {
                ...oldTicket,
                status: "Closed" as const, // Close it
                timerEndsAt: undefined,
                timerExpired: false,
                activityLog: [
                    ...(oldTicket.activityLog || []),
                    {
                        id: Math.random().toString(36).substr(2, 9),
                        author: "You",
                        message: `Transferred to ${toTeam} (New ID: ${newId})`,
                        timestamp: new Date().toISOString(),
                        type: "transfer" as const
                    }
                ]
            };

            // Return new list: replace old ticket with updated one, AND add new ticket
            return [...prev.filter(t => t.id !== ticketId), updatedOldTicket, newTicket];
        }));
    }, [setTickets, selectNextTicket]);

    const handleCreateTicket = (data: { title: string; clientName: string; accountNumber: string; description: string }) => {
        const newTicket: Ticket = {
            id: generateTicketId("Advisor Services"), // Default to Advisor Services prefix ASH
            title: data.title,
            clientName: data.clientName,
            accountNumber: data.accountNumber,
            status: "Action Required", // Start as Action Required
            assignedTeam: "Unassigned",
            creator: "You",
            owner: "N/A",
            createdAt: new Date().toISOString(),
            description: data.description,
            transferHistory: [],
            activityLog: [{
                id: Math.random().toString(36).substr(2, 9),
                author: "You",
                message: "Created ticket",
                timestamp: new Date().toISOString(),
                type: "status_change"
            }]
        };
        setTickets(prev => [newTicket, ...prev]);
        setSelectedTicketId(newTicket.id);
        setActiveTab("watchlist");
    };

    const handleAssignToMe = useCallback((ticketId: string) => {
        startTransition(() => setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                const reason = "Self-assigned";
                const team = selectedTeamRef.current;
                return {
                    ...t,
                    assignedTeam: team, // Assign to the current team context
                    status: "Action Required",
                    owner: "You",
                    transferHistory: [
                        ...t.transferHistory,
                        { from: t.assignedTeam, to: team, timestamp: new Date().toISOString(), reason }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        { id: Math.random().toString(36).substr(2, 9), author: "You", message: `Reassigned to ${team}: "${reason}"`, timestamp: new Date().toISOString(), type: "transfer" }
                    ]
                };
            }
            return t;
        })));
    }, [setTickets]);

    const handleUnassign = useCallback((ticketId: string) => {
        // If on my-queue, ticket will leave the list — select next
        if (activeTab === 'my-queue') {
            selectNextTicket(ticketId);
        }
        startTransition(() => setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                const reason = "Unassigned by user";
                const team = selectedTeamRef.current;
                return {
                    ...t,
                    assignedTeam: team, // Keep in same team, just remove owner
                    status: "Action Required",
                    owner: "N/A",
                    transferHistory: [
                        ...t.transferHistory,
                        { from: t.assignedTeam, to: team, timestamp: new Date().toISOString(), reason }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        { id: Math.random().toString(36).substr(2, 9), author: "You", message: `Unassigned: "${reason}"`, timestamp: new Date().toISOString(), type: "transfer" }
                    ]
                };
            }
            return t;
        })));
    }, [setTickets, activeTab, selectNextTicket]);

    const handleAddActivity = useCallback((ticketId: string, message: string, type: 'note' | 'reply', attachments?: string[]) => {
        startTransition(() => setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                // If replying to client, status becomes "Awaiting Input"
                let newStatus = t.status;
                if (type === 'reply') {
                    newStatus = 'Awaiting Input';
                }

                return {
                    ...t,
                    status: newStatus,
                    activityLog: [
                        ...(t.activityLog || []),
                        {
                            id: Math.random().toString(36).substr(2, 9),
                            author: "You",
                            message: message,
                            timestamp: new Date().toISOString(),
                            attachments: attachments,
                            type: type
                        }
                    ]
                };
            }
            return t;
        })));
    }, [setTickets]);

    const handleClone = useCallback((ticketId: string, toTeam: Team, note: string) => {
        startTransition(() => setTickets(prev => {
            const original = prev.find(t => t.id === ticketId);
            if (!original) return prev;

            const newId = generateTicketId(toTeam);
            const now = new Date().toISOString();

            // Create cloned ticket for the destination team
            const clonedTicket: Ticket = {
                ...original,
                id: newId,
                assignedTeam: toTeam,
                owner: "N/A",
                status: "Action Required",
                transferHistory: [
                    ...original.transferHistory,
                    { from: original.assignedTeam, to: toTeam, timestamp: now, reason: note || "Cloned" }
                ],
                activityLog: [
                    ...(original.activityLog || []),
                    {
                        id: Math.random().toString(36).substr(2, 9),
                        author: "System",
                        message: `Cloned from ${original.assignedTeam} (Original ID: ${original.id})${note ? ` — ${note}` : ""}`,
                        timestamp: now,
                        type: "transfer" as const
                    }
                ]
            };

            // Update original ticket's activity log
            const updatedOriginal: Ticket = {
                ...original,
                activityLog: [
                    ...(original.activityLog || []),
                    {
                        id: Math.random().toString(36).substr(2, 9),
                        author: "You",
                        message: `Cloned to ${toTeam} (New ID: ${newId})${note ? ` — ${note}` : ""}`,
                        timestamp: now,
                        type: "transfer" as const
                    }
                ]
            };

            return [...prev.filter(t => t.id !== ticketId), updatedOriginal, clonedTicket];
        }));
    }, [setTickets]);

    const handleCloseTicket = useCallback((ticketId: string, status: 'Completed' | 'Closed', message: string, type: 'note' | 'reply') => {

        selectNextTicket(ticketId);
        startTransition(() => setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                return {
                    ...t,
                    status: status,
                    timerEndsAt: undefined,
                    timerExpired: false,
                    activityLog: [
                        ...(t.activityLog || []),
                        {
                            id: Math.random().toString(36).substr(2, 9),
                            author: "You",
                            message: message,
                            timestamp: new Date().toISOString(),
                            type: type
                        },
                        {
                            id: Math.random().toString(36).substr(2, 9) + "_status",
                            author: "You",
                            message: `Marked as ${status}`,
                            timestamp: new Date().toISOString(),
                            type: "status_change"
                        }
                    ]
                };
            }
            return t;
        })));
    }, [setTickets, selectNextTicket]);

    const handleUpdateTicket = useCallback((id: string, updates: Partial<Ticket>) => {
        startTransition(() => setTickets(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t)));
    }, [setTickets]);

    const handleTransferWrapped = useCallback((id: string, team: Team) => {
        handleTransfer(id, team, "Manual transfer");
    }, [handleTransfer]);

    const handleSelectTicket = useCallback((t: Ticket) => {
        setSelectedTicketId(t.id);
    }, []);

    return (
        <div className="flex h-[calc(100vh-6rem)] w-full gap-4 p-4">
            {/* Sidebar / List View */}
            <div className={cn(
                "flex flex-col rounded-xl bg-card overflow-hidden transition-all duration-300",
                isSidebarCollapsed ? "w-24 min-w-[6rem]" : "w-[350px] shrink-0"
            )}>
                <div className={cn("p-2 flex items-center gap-1", isSidebarCollapsed && "justify-center p-2")}>
                    {!isSidebarCollapsed && (
                        <Select
                            value={selectedTeam}
                            onValueChange={(v) => setSelectedTeam(v as Team)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Team" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Advisor Services">Advisor Services</SelectItem>
                                <SelectItem value="Compliance">Compliance</SelectItem>
                                <SelectItem value="Principal Review Desk">Principal Review Desk</SelectItem>
                                <SelectItem value="Direct Business">Direct Business</SelectItem>
                                <SelectItem value="Alternative Investments">Alternative Investments</SelectItem>
                                <SelectItem value="Asset Movement">Asset Movement</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                        title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                    >
                        {isSidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                    </Button>
                </div>

                {!isSidebarCollapsed && (
                    <Tabs
                        value={activeTab}
                        onValueChange={setActiveTab}
                        className="w-full flex-1 flex flex-col"
                    >
                        <div className="px-4 py-3 border-b border-border">
                            <TabsList className="w-full h-auto bg-transparent p-0 flex justify-between gap-2">
                                <TabsTrigger
                                    value="my-queue"
                                    className="h-auto p-0 bg-transparent text-xs font-semibold text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:font-bold data-[state=active]:shadow-none transition-all hover:text-foreground/80"
                                >
                                    My Queue
                                </TabsTrigger>
                                <TabsTrigger
                                    value="watchlist"
                                    className="h-auto p-0 bg-transparent text-xs font-semibold text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:font-bold data-[state=active]:shadow-none transition-all hover:text-foreground/80"
                                >
                                    Unassigned
                                </TabsTrigger>
                                <TabsTrigger
                                    value="all_status"
                                    className="h-auto p-0 bg-transparent text-xs font-semibold text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:font-bold data-[state=active]:shadow-none transition-all hover:text-foreground/80"
                                >
                                    All
                                </TabsTrigger>
                                <TabsTrigger
                                    value="activity"
                                    className="h-auto p-0 bg-transparent text-xs font-semibold text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:font-bold data-[state=active]:shadow-none transition-all hover:text-foreground/80"
                                >
                                    Activity
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="my-queue" className="flex-1 overflow-hidden m-0 min-h-0">
                            <TicketList
                                tickets={myQueue}
                                selectedTicketId={selectedTicketId}
                                onSelectTicket={handleSelectTicket}
                                title="My Items"
                            />
                        </TabsContent>

                        <TabsContent value="watchlist" className="flex-1 overflow-hidden m-0 min-h-0">
                            <TicketList
                                tickets={unassignedItems}
                                selectedTicketId={selectedTicketId}
                                onSelectTicket={handleSelectTicket}
                                title="Unassigned"
                            />
                        </TabsContent>

                        <TabsContent value="all_status" className="flex-1 overflow-hidden m-0 min-h-0">
                            <TicketList
                                tickets={allStatusTickets}
                                selectedTicketId={selectedTicketId}
                                onSelectTicket={handleSelectTicket}
                                title="All Tickets"
                                headerActions={
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => setStatusFilter('all')}
                                            className={cn("px-2 py-1 text-xs rounded-md transition-colors", statusFilter === 'all' ? "bg-primary/10 text-primary font-medium dark:bg-primary/20 dark:text-white" : "text-muted-foreground hover:bg-muted dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800")}
                                        >
                                            All
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('open')}
                                            className={cn("px-2 py-1 text-xs rounded-md transition-colors", statusFilter === 'open' ? "bg-primary/10 text-primary font-medium dark:bg-primary/20 dark:text-white" : "text-muted-foreground hover:bg-muted dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800")}
                                        >
                                            Open
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('completed')}
                                            className={cn("px-2 py-1 text-xs rounded-md transition-colors", statusFilter === 'completed' ? "bg-primary/10 text-primary font-medium dark:bg-primary/20 dark:text-white" : "text-muted-foreground hover:bg-muted dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800")}
                                        >
                                            Completed
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('closed')}
                                            className={cn("px-2 py-1 text-xs rounded-md transition-colors", statusFilter === 'closed' ? "bg-primary/10 text-primary font-medium dark:bg-primary/20 dark:text-white" : "text-muted-foreground hover:bg-muted dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800")}
                                        >
                                            Closed
                                        </button>
                                    </div>
                                }
                            />
                        </TabsContent>
                        <TabsContent value="activity" className="flex-1 overflow-y-auto p-0 m-0">
                            <div className="p-4 space-y-4">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Activity ({allActivities.length})</h3>
                                <div className="relative">
                                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search activity..."
                                        value={activitySearch}
                                        onChange={(e) => setActivitySearch(e.target.value)}
                                        className="pl-8"
                                    />
                                </div>
                            </div>
                            <div className="p-2 space-y-3">
                                {allActivities.map((activity) => {
                                    const isTransferred = activity.type === 'transfer' && activity.message.includes('Transferred to');
                                    return (
                                        <div key={activity.id + activity.ticketId} className="rounded-lg border border-border/5 dark:border-white/5 p-3 bg-background/50 shadow-sm text-sm">
                                            <div className="flex justify-between items-start mb-1 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-foreground">{activity.author}</span>
                                                    {/* Show Ticket ID for context */}
                                                    <span className={cn("font-mono text-[10px]", isTransferred ? "line-through text-muted-foreground" : "")}>
                                                        {/* We don't have ticket ID in activity object directly created in previous steps, 
                                                   but `allActivities` map adds `ticketId`.
                                                   Wait, `allActivities` adds `ticketId` and `ticketTitle`. 
                                                   But does it map the ID from the ticket or the activity?
                                                   It maps from the ticket: `ticketId: t.id`.
                                                   The user wants the TICKET NUMBER struck through.
                                                */}
                                                        {activity.ticketId}
                                                    </span>
                                                </div>
                                                <span>{new Date(activity.timestamp).toLocaleString()}</span>
                                            </div>
                                            <div
                                                className="font-medium text-foreground dark:text-white cursor-pointer hover:underline mb-1 truncate"
                                                onClick={() => {
                                                    setSelectedTicketId(activity.ticketId);
                                                }}
                                            >
                                                {activity.ticketTitle}
                                            </div>
                                            <p className={`${activity.type === 'transfer' ? 'text-blue-400 italic' : ''}`}>
                                                {activity.message}
                                            </p>
                                        </div>
                                    );
                                })}
                                {allActivities.length === 0 && (
                                    <div className="p-4 text-center text-muted-foreground text-sm">
                                        No activity recorded.
                                    </div>
                                )}
                            </div>
                        </TabsContent>
                    </Tabs>
                )}

                {isSidebarCollapsed && (
                    <div className="flex-1 flex flex-col items-center gap-3 py-4 overflow-y-auto w-full no-scrollbar">
                        {(activeTab === 'my-queue' ? myQueue :
                            activeTab === 'watchlist' ? unassignedItems :
                                activeTab === 'all_status' ? allStatusTickets :
                                    []).map((ticket) => (
                                        <button
                                            key={ticket.id}
                                            onClick={() => setSelectedTicketId(ticket.id)}
                                            title={`${ticket.title} • ${ticket.clientName || 'No Client'} \n(${ticket.status})`}
                                            className={cn(
                                                "w-[4.5rem] h-8 rounded-md flex items-center justify-center text-[10px] font-mono font-bold transition-all border shrink-0 relative",
                                                selectedTicketId === ticket.id
                                                    ? "bg-primary text-primary-foreground border-primary shadow-md z-10"
                                                    : "bg-secondary/50 text-muted-foreground border-transparent hover:border-primary/50 hover:bg-secondary"
                                            )}
                                        >
                                            {ticket.id}

                                            {/* Status Indicator Dot */}
                                            {["Action Required", "Awaiting Input"].includes(ticket.status) && (
                                                <span className={cn(
                                                    "absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-card",
                                                    ticket.status === 'Action Required' ? "bg-rose-500" : "bg-purple-500"
                                                )} />
                                            )}
                                        </button>
                                    ))}

                        {(activeTab === 'activity') && (
                            <div className="text-[10px] text-muted-foreground text-center px-1">
                                Activity Feed
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Main Workspace */}
            <div className="flex-1 rounded-xl bg-card overflow-hidden">
                <TicketDetailPanel
                    ticket={selectedTicket}
                    onTransfer={handleTransferWrapped}
                    onCloneTicket={handleClone}
                    onAssignToMe={handleAssignToMe}
                    onUnassign={handleUnassign}
                    onAddActivity={handleAddActivity}
                    onCloseTicket={handleCloseTicket}
                    onUpdateTicket={handleUpdateTicket}
                    showExtendButton={activeTab === 'my-queue'}
                />
            </div>
        </div>
    );
}

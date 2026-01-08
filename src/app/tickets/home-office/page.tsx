"use client";

import { useState, useEffect } from "react";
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
import { Input } from "@/components/ui/input"; // Added Import
import { ChevronDown, Search } from "lucide-react"; // Added Search icon
import { cn } from "@/lib/utils";



export default function TicketingPage() {
    const { tickets, setTickets } = useTicket();
    const [selectedTicketId, setSelectedTicketId] = useState<string | undefined>(undefined);
    const [activeTab, setActiveTab] = useState("my-queue");
    const [selectedTeam, setSelectedTeam] = useState<Team>("Advisor Services");
    const [activitySearch, setActivitySearch] = useState(""); // Added state

    // Migration effect removed as it is handled in provider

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

    // Filter tickets based on Selected Team
    const myQueue = tickets.filter(t => t.assignedTeam === selectedTeam && t.owner === "You" && ["Open", "Awaiting Input", "Action Required"].includes(t.status));

    const unassignedItems = tickets.filter(t => t.assignedTeam === selectedTeam && (t.owner === "N/A" || !t.owner));

    const openTickets = tickets.filter(t => t.assignedTeam === selectedTeam && (t.status === "Open" || t.status === "Awaiting Input" || t.status === "Action Required"));
    const completedTickets = tickets.filter(t => t.assignedTeam === selectedTeam && t.status === "Completed");
    const closedTickets = tickets.filter(t => t.assignedTeam === selectedTeam && t.status === "Closed");

    // All tickets for the selected team
    const allStatusTickets = tickets.filter(t => t.assignedTeam === selectedTeam && ["Open", "Awaiting Input", "Action Required", "Completed", "Closed"].includes(t.status));

    // Aggregate all activities for the selected team
    const allActivities = tickets
        .filter(t => t.assignedTeam === selectedTeam)
        .flatMap(t =>
            (t.activityLog || []).map(a => ({
                ...a,
                ticketTitle: t.title,
                ticketId: t.id
            }))
        )
        .filter(a => { // Added filter
            if (!activitySearch) return true;
            const searchLower = activitySearch.toLowerCase();
            return (
                a.message.toLowerCase().includes(searchLower) ||
                a.author.toLowerCase().includes(searchLower) ||
                a.ticketTitle.toLowerCase().includes(searchLower)
            );
        })
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const selectedTicket = tickets.find(t => t.id === selectedTicketId) || undefined;

    const handleTransfer = (ticketId: string, toTeam: Team, reason: string) => {
        setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                return {
                    ...t,
                    assignedTeam: toTeam,
                    owner: "N/A", // Explicitly unassign
                    transferHistory: [
                        ...t.transferHistory,
                        {
                            from: t.assignedTeam,
                            to: toTeam,
                            timestamp: new Date().toISOString(),
                            reason
                        }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        {
                            id: Math.random().toString(36).substr(2, 9),
                            author: "You",
                            message: `Reassigned to ${toTeam}: "${reason}"`,
                            timestamp: new Date().toISOString(),
                            type: "transfer"
                        }
                    ]
                };
            }
            return t;
        }));
    };

    const handleCreateTicket = (data: { title: string; clientName: string; accountNumber: string; household: string; priority: "Low" | "Medium" | "High"; description: string }) => {
        const newTicket: Ticket = {
            id: `ASH-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
            title: data.title,
            clientName: data.clientName,
            accountNumber: data.accountNumber,
            household: data.household,
            status: "Open", // Start as Open
            assignedTeam: "Unassigned",
            creator: "You",
            owner: "N/A",
            createdAt: new Date().toISOString(),
            description: data.description,
            priority: data.priority,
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

    const handleAssignToMe = (ticketId: string) => {
        setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                const reason = "Self-assigned";
                return {
                    ...t,
                    assignedTeam: selectedTeam, // Assign to the current team context
                    status: "Open",
                    owner: "You",
                    transferHistory: [
                        ...t.transferHistory,
                        { from: t.assignedTeam, to: selectedTeam, timestamp: new Date().toISOString(), reason }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        { id: Math.random().toString(36).substr(2, 9), author: "You", message: `Reassigned to ${selectedTeam}: "${reason}"`, timestamp: new Date().toISOString(), type: "transfer" }
                    ]
                };
            }
            return t;
        }));
    };

    const handleUnassign = (ticketId: string) => {
        setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                const reason = "Unassigned by user";
                return {
                    ...t,
                    assignedTeam: selectedTeam, // Keep in same team, just remove owner
                    status: "Open",
                    owner: "N/A",
                    transferHistory: [
                        ...t.transferHistory,
                        { from: t.assignedTeam, to: selectedTeam, timestamp: new Date().toISOString(), reason }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        { id: Math.random().toString(36).substr(2, 9), author: "You", message: `Unassigned: "${reason}"`, timestamp: new Date().toISOString(), type: "transfer" }
                        // Changed message to reflect it's unassigned within the current team
                    ]
                };
            }
            return t;
        }));
    };

    const handleAddActivity = (ticketId: string, message: string, type: 'note' | 'reply') => {
        setTickets(prev => prev.map(t => {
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
                            type: type
                        }
                    ]
                };
            }
            return t;
        }));
    };

    const handleCloseTicket = (ticketId: string, status: 'Completed' | 'Closed', message: string, type: 'note' | 'reply') => {
        setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                return {
                    ...t,
                    status: status,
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
        }));
    };

    return (
        <div className="flex h-[calc(100vh-6rem)] w-full gap-4 p-4">
            {/* Sidebar / List View */}
            <div className="w-1/3 min-w-[300px] flex flex-col rounded-xl border dark:border-white/10 bg-card shadow-sm">
                <div className="p-2 border-b dark:border-white/10">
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
                            <SelectItem value="Operations">Operations</SelectItem>
                            <SelectItem value="Principal Review Desk">Principal Review Desk</SelectItem>
                            <SelectItem value="Direct Business">Direct Business</SelectItem>
                            <SelectItem value="Alternative Investments">Alternative Investments</SelectItem>
                            <SelectItem value="Asset Movement">Asset Movement</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="w-full flex-1 flex flex-col"
                >
                    <div className="p-2">
                        <TabsList className="w-full grid grid-cols-4">
                            <TabsTrigger value="my-queue">My Queue</TabsTrigger>
                            <TabsTrigger value="watchlist">Unassigned</TabsTrigger>
                            <TabsTrigger value="activity">Activity</TabsTrigger>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <div
                                        role="button"
                                        className={cn(
                                            "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-background/50 hover:text-foreground cursor-pointer",
                                            ["pending", "completed", "closed", "all_status", "open"].includes(activeTab) && "bg-background text-foreground shadow-sm"
                                        )}
                                    >
                                        {activeTab === 'all_status' ? 'All' : activeTab === 'open' ? 'Open' : activeTab === 'completed' ? 'Completed' : activeTab === 'closed' ? 'Closed' : 'All'} <ChevronDown className="ml-1 h-3 w-3" />
                                    </div>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setActiveTab("all_status")}>
                                        All
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setActiveTab("open")}>
                                        Open
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setActiveTab("completed")}>
                                        Completed
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setActiveTab("closed")}>
                                        Closed
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </TabsList>
                    </div>

                    <TabsContent value="my-queue" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={myQueue}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="My Items"
                        />
                    </TabsContent>

                    <TabsContent value="watchlist" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={unassignedItems}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="Unassigned"
                        />
                    </TabsContent>

                    <TabsContent value="open" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={openTickets}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="Open"
                        />
                    </TabsContent>
                    <TabsContent value="completed" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={completedTickets}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="Completed"
                        />
                    </TabsContent>

                    <TabsContent value="closed" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={closedTickets}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="Closed"
                        />
                    </TabsContent>
                    <TabsContent value="all_status" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={allStatusTickets}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="All Tickets"
                        />
                    </TabsContent>
                    <TabsContent value="activity" className="flex-1 overflow-y-auto p-0 m-0">
                        <div className="p-4 space-y-4">
                            <h3 className="font-semibold text-lg">Activity</h3>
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
                            {allActivities.map((activity) => (
                                <div key={activity.id + activity.ticketId} className="rounded-lg border dark:border-white/10 border-border/10 p-3 bg-background shadow-sm text-sm">
                                    <div className="flex justify-between items-start mb-1 text-xs text-muted-foreground">
                                        <span className="font-semibold text-foreground">{activity.author}</span>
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
                            ))}
                            {allActivities.length === 0 && (
                                <div className="p-4 text-center text-muted-foreground text-sm">
                                    No activity recorded.
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Main Workspace */}
            <div className="flex-1 rounded-xl border bg-card shadow-sm overflow-hidden">
                <TicketDetailPanel
                    ticket={selectedTicketId ? tickets.find(t => t.id === selectedTicketId) : undefined}
                    onTransfer={(id, team) => handleTransfer(id, team, "Manual transfer")}
                    onAssignToMe={handleAssignToMe}
                    onUnassign={handleUnassign}
                    onAddActivity={handleAddActivity}
                    onCloseTicket={handleCloseTicket}
                />
            </div>
        </div>
    );
}

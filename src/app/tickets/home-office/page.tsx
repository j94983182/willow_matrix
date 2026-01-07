"use client";

import { useState, useEffect } from "react";
import { Ticket, Team } from "@/types/ticket";
import { TicketList } from "@/components/tickets/TicketList";
import { TicketDetailPanel } from "@/components/tickets/TicketDetailPanel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Mock Data
const MOCK_TICKETS: Ticket[] = [
    {
        id: "ASH-0001",
        title: "Wire Transfer - Smith Household",
        clientName: "John & Jane Smith",
        creator: "Sarah Advisor",
        owner: "You",
        status: "Open", // Was Pending
        assignedTeam: "Operations",
        createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(), // 20m ago
        description: "Client requested wire transfer of $500k to external account. Signature verification needed.",
        priority: "High",
        transferHistory: [],
        activityLog: [
            { id: "a1", author: "Advisor", message: "Created ticket", timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(), type: "status_change" },
            { id: "a2", author: "Josh (Ops)", message: "Signature looks mismatched.", timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(), type: "note" }
        ]
    },
    {
        id: "ASH-0002",
        title: "New Account Opening - Jones",
        clientName: "Bob Jones",
        creator: "Mike Advisor",
        owner: "You",
        status: "Open", // Was Pending
        assignedTeam: "Operations",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2h ago
        description: "Missing ID copy for joint owner.",
        priority: "Medium",
        transferHistory: [
            { from: "Advisor Services", to: "Operations", timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), reason: "Escalated to Ops for review" }
        ],
        activityLog: []
    },
    {
        id: "ASH-0003",
        title: "Trade Correction",
        clientName: "Alice Wonderland",
        creator: "Tom Trader",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Principal Review Desk",
        priority: "Low",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        transferHistory: [],
    },
    {
        id: "ASH-0004",
        title: "Roth Conversion Request",
        clientName: "Robert Paulson",
        creator: "Sarah Advisor",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Advisor Services",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        transferHistory: [],
    },
    {
        id: "ASH-0005",
        title: "Beneficiary Update",
        clientName: "Marla Singer",
        creator: "Mike Advisor",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Compliance",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        transferHistory: [],
    },
    {
        id: "ASH-0006",
        title: "Address Change Verification",
        clientName: "Tyler Durden",
        creator: "Tom Trader",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Direct Business",
        priority: "Low",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
        transferHistory: [],
    },
    {
        id: "ASH-0007",
        title: "Margin Agreement Review",
        clientName: "Chloe Walsh",
        creator: "Sarah Advisor",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Principal Review Desk",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
        transferHistory: [],
    },
    {
        id: "ASH-0008",
        title: "External Asset Transfer",
        clientName: "Raymond K. Hessel",
        creator: "Mike Advisor",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Asset Movement",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
        transferHistory: [],
    },
    {
        id: "9",
        title: "Large Cash Deposit Alert",
        clientName: "Angel Face",
        creator: "System Alert",
        owner: "N/A",
        status: "Open", // Was Pending
        assignedTeam: "Compliance",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
        transferHistory: [],
    },
    // New mocks for other statuses
    {
        id: "10",
        title: "Closed Account Archive",
        clientName: "Cornelius",
        creator: "System",
        owner: "You",
        status: "Closed",
        assignedTeam: "Operations",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 100).toISOString(),
        transferHistory: [],
    },
    {
        id: "11",
        title: "Resolved Inquiry",
        clientName: "Rupert",
        creator: "Sarah Advisor",
        owner: "You",
        status: "Completed",
        assignedTeam: "Operations",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(),
        transferHistory: [],
    }
];

export default function TicketingPage() {
    const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS);
    const [selectedTicketId, setSelectedTicketId] = useState<string | undefined>(undefined);
    const [activeTab, setActiveTab] = useState("my-queue");

    // Migration effect to fix stale state (Pending -> Open)
    useEffect(() => {
        setTickets(prev => prev.map(t => {
            let updated = { ...t };
            let changed = false;
            // @ts-ignore - Handle legacy 'Pending' status if present in state
            if (t.status === 'Pending') {
                updated.status = 'Open';
                changed = true;
            }
            if (t.owner === 'Pending') {
                updated.owner = 'N/A';
                changed = true;
            }
            return changed ? updated : t;
        }));
    }, []);

    // Filter tickets for "My Queue" (Assigned to Operations)
    // "My Queue" generally means tickets I need to look at.
    // If we assume "Operations" is "My Queue", we show Open, Awaiting Input, Action Required.
    const myQueue = tickets.filter(t => t.assignedTeam === "Operations" && ["Open", "Awaiting Input", "Action Required"].includes(t.status));

    const watchList = tickets.filter(t => t.assignedTeam !== "Operations");

    const openTickets = tickets.filter(t => t.status === "Open" || t.status === "Awaiting Input" || t.status === "Action Required");
    const completedTickets = tickets.filter(t => t.status === "Completed");
    const closedTickets = tickets.filter(t => t.status === "Closed");
    // All tickets
    const allStatusTickets = tickets.filter(t => ["Open", "Awaiting Input", "Action Required", "Completed", "Closed"].includes(t.status));

    // Aggregate all activities
    const allActivities = tickets.flatMap(t =>
        (t.activityLog || []).map(a => ({
            ...a,
            ticketTitle: t.title,
            ticketId: t.id
        }))
    ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const selectedTicket = tickets.find(t => t.id === selectedTicketId) || undefined;

    const handleTransfer = (ticketId: string, toTeam: Team, reason: string) => {
        setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                return {
                    ...t,
                    assignedTeam: toTeam,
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
                    assignedTeam: "Operations",
                    status: "Open", // Reset to Open when assigned? Or keep current status? Usually if unassigned it might be open.
                    owner: "You",
                    transferHistory: [
                        ...t.transferHistory,
                        { from: t.assignedTeam, to: "Operations", timestamp: new Date().toISOString(), reason }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        { id: Math.random().toString(36).substr(2, 9), author: "You", message: `Reassigned to Operations: "${reason}"`, timestamp: new Date().toISOString(), type: "transfer" }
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
                    assignedTeam: "Unassigned",
                    status: "Open",
                    owner: "N/A",
                    transferHistory: [
                        ...t.transferHistory,
                        { from: t.assignedTeam, to: "Unassigned", timestamp: new Date().toISOString(), reason }
                    ],
                    activityLog: [
                        ...(t.activityLog || []),
                        { id: Math.random().toString(36).substr(2, 9), author: "You", message: `Reassigned to Unassigned: "${reason}"`, timestamp: new Date().toISOString(), type: "transfer" }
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

    return (
        <div className="flex h-[calc(100vh-6rem)] w-full gap-4 p-4">
            {/* Sidebar / List View */}
            <div className="w-1/3 min-w-[300px] flex flex-col rounded-xl border bg-card shadow-sm">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col">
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
                                            ["pending", "completed", "closed", "all_status"].includes(activeTab) && "bg-background text-foreground shadow-sm"
                                        )}
                                    >
                                        {activeTab === 'all_status' ? 'All' : 'All'} <ChevronDown className="ml-1 h-3 w-3" />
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
                            title="My Queue"
                        />
                    </TabsContent>
                    <TabsContent value="watchlist" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={watchList}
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
                        <div className="p-4">
                            <h3 className="font-semibold text-lg">Team Activity</h3>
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
                    ticket={selectedTicket}
                    onTransfer={(id, team) => handleTransfer(id, team, "Manual transfer")}
                    onCreate={handleCreateTicket}
                    onAssignToMe={handleAssignToMe}
                    onUnassign={handleUnassign}
                    onAddActivity={handleAddActivity}
                />
            </div>
        </div>
    );
}

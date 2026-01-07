"use client";

import { useState } from "react";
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
        status: "Pending",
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
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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
        owner: "Pending",
        status: "Pending",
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

    // Filter tickets for "My Queue" (Assigned to Operations)
    const myQueue = tickets.filter(t => t.assignedTeam === "Operations" && t.status === "Pending");
    // Unassigned list: Explicitly "Unassigned" OR tickets from other teams (legacy "watchlist" behavior)
    // Based on user request "unassigned should stay as a constant", and tickets go back to "unassigned inbox".
    // So "Unassigned" tab should show items with assignedTeam="Unassigned".
    // But previously we treated everything NOT Operations as "Unassigned/Watchlist".
    // I will broaden "Unassigned" to mean: assignedTeam === 'Unassigned' OR assignedTeam not in ['Operations'].
    // Effectively the same as before, but ensuring our new "Unassigned" team type is caught.
    const watchList = tickets.filter(t => t.assignedTeam !== "Operations");

    const pendingTickets = tickets.filter(t => t.status === "Pending");
    const completedTickets = tickets.filter(t => t.status === "Completed");
    const closedTickets = tickets.filter(t => t.status === "Closed");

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

    const handleCreateTicket = (data: { title: string; clientName: string; accountNumber: string; priority: "Low" | "Medium" | "High"; description: string }) => {
        const newTicket: Ticket = {
            id: `ASH-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
            title: data.title,
            clientName: data.clientName,
            accountNumber: data.accountNumber,
            status: "Pending",
            assignedTeam: "Operations",
            creator: "You",
            owner: "Pending",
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
        setActiveTab("my-queue");
    };

    const handleAssignToMe = (ticketId: string) => {
        setTickets(prev => prev.map(t => {
            if (t.id === ticketId) {
                const reason = "Self-assigned";
                return {
                    ...t,
                    assignedTeam: "Operations",
                    status: "Pending",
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
                    status: "Pending",
                    owner: "Pending",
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
                return {
                    ...t,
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
                                            ["pending", "completed", "closed"].includes(activeTab) && "bg-background text-foreground shadow-sm"
                                        )}
                                    >
                                        All <ChevronDown className="ml-1 h-3 w-3" />
                                    </div>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setActiveTab("pending")}>
                                        Pending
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
                    <TabsContent value="pending" className="flex-1 overflow-hidden m-0">
                        <TicketList
                            tickets={pendingTickets}
                            selectedTicketId={selectedTicketId}
                            onSelectTicket={(t) => setSelectedTicketId(t.id)}
                            title="Pending"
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

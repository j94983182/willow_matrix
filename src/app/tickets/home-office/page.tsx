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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Mock Data
const MOCK_TICKETS: Ticket[] = [
    // --- OPERATIONS (Your primary team) ---
    {
        id: "OPS-1001",
        title: "Urgent Wire Transfer Review",
        clientName: "John & Jane Smith",
        accountNumber: "8829-1029",
        household: "Smith Family Trust",
        creator: "Sarah Advisor",
        owner: "You",
        status: "Open",
        assignedTeam: "Operations",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        description: "Client requested same-day wire of $500k. Signature verified, needs final release.",
        transferHistory: [],
        activityLog: [
            { id: "a1", author: "Sarah Advisor", message: "Created ticket", timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), type: "status_change" },
            { id: "a2", author: "You", message: "Self-assigned for review", timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(), type: "transfer" }
        ]
    },
    {
        id: "OPS-1002",
        title: "Account Closure - Deceased",
        clientName: "Robert Paulson",
        accountNumber: "1102-3948",
        household: "Paulson Estate",
        creator: "Mike Advisor",
        owner: "You",
        status: "Awaiting Input",
        assignedTeam: "Operations",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
        description: "Waiting for death certificate upload from advisor.",
        transferHistory: [],
        activityLog: [
            { id: "a3", author: "You", message: "Requested death cert from Mike", timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(), type: "reply" }
        ]
    },
    {
        id: "OPS-1003",
        title: "Beneficiary Update Error",
        clientName: "Marla Singer",
        accountNumber: "9938-1122",
        household: "Singer Individual",
        creator: "System",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Operations",
        priority: "Low",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        description: "System flagged an error during auto-processing of beneficiary form.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "OPS-1004",
        title: "Check Deposit > $50k",
        clientName: "Tyler Durden",
        accountNumber: "7733-1001",
        household: "Paper St. Soap Co",
        creator: "ATM System",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Operations",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        description: "Large check deposit requires manual clearing.",
        transferHistory: [],
        activityLog: []
    },

    // --- ADVISOR SERVICES (Default selection) ---
    {
        id: "SHH-2001",
        title: "Platform Access Issue",
        clientName: "New Assoc. User",
        accountNumber: "N/A",
        household: "N/A",
        creator: "Bob Manager",
        owner: "You",
        status: "Open",
        assignedTeam: "Advisor Services",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        description: "New associate cannot access trading platform. Error code 403.",
        transferHistory: [],
        activityLog: [
            { id: "a4", author: "Bob Manager", message: "Ticket created", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), type: "status_change" },
            { id: "a5", author: "You", message: "Investigating permissions", timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), type: "note" }
        ]
    },
    {
        id: "SHH-2002",
        title: "Fee Billing Inquiry",
        clientName: "Multiple Clients",
        accountNumber: "N/A",
        household: "Acme Wealth",
        creator: "Alice Advisor",
        owner: "You",
        status: "Awaiting Input",
        assignedTeam: "Advisor Services",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        description: "Q4 billing looks incorrect for household group B.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "SHH-2003",
        title: "New Rep Onboarding",
        clientName: "David Davidson",
        accountNumber: "N/A",
        household: "Davidson Financial",
        creator: "Ops Manager",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Advisor Services",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        description: "Setup credentials and entitlements for new joiner.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "SHH-2004",
        title: "Report Configuration",
        clientName: "N/A",
        accountNumber: "N/A",
        household: "Zenith Capital",
        creator: "Tom User",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Advisor Services",
        priority: "Low",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
        description: "Need help customizing the monthly performance report template.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "SHH-2005",
        title: "System Latency Report",
        clientName: "N/A",
        accountNumber: "N/A",
        household: "Global Advisors",
        creator: "System Monitor",
        owner: "N/A",
        status: "Closed",
        assignedTeam: "Advisor Services",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
        description: "Reports of slow loading times on trade blotter.",
        transferHistory: [],
        activityLog: [
            { id: "a6", author: "System", message: "Resolved by network team", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 80).toISOString(), type: "status_change" }
        ]
    },

    // --- COMPLIANCE ---
    {
        id: "CMP-3001",
        title: "AML Alert: Rapid Movement",
        clientName: "Crypto King LLC",
        accountNumber: "4401-2299",
        household: "Crypto King Corp",
        creator: "AML System",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Compliance",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
        description: "$1.2M moved in and out within 24 hours. Pattern matching flagged.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "CMP-3002",
        title: "Senior Protection Review",
        clientName: "Edith Elder",
        accountNumber: "1192-3301",
        household: "Elder Trust",
        creator: "Sarah Advisor",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Compliance",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
        description: "Concern about cognitive decline and new power of attorney request.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "CMP-3003",
        title: "Marketing Material Approval",
        clientName: "N/A",
        accountNumber: "N/A",
        household: "N/A",
        creator: "Marketing Dept",
        owner: "You",
        status: "Action Required",
        assignedTeam: "Compliance",
        priority: "Low",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        description: "Review new Q1 slide deck for regulatory compliance.",
        transferHistory: [],
        activityLog: []
    },

    // --- PRINCIPAL REVIEW DESK ---
    {
        id: "PRD-4001",
        title: "Option Level 3 Approval",
        clientName: "Risk Taker Inc",
        accountNumber: "5501-2200",
        household: "Risk Taker Inc",
        creator: "Tom Trader",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Principal Review Desk",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        description: "Application for uncovered calls. Suitability check required.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "PRD-4002",
        title: "Trade Error Correction",
        clientName: "Oopsie Daisy",
        accountNumber: "1234-5678",
        household: "Daisy Family",
        creator: "Mike Advisor",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Principal Review Desk",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        description: "Bought 1000 shares instead of 100. Requesting bust/adjust.",
        transferHistory: [],
        activityLog: []
    },

    // --- ASSET MOVEMENT ---
    {
        id: "AM-5001",
        title: "ACAT Transfer In",
        clientName: "New Client X",
        accountNumber: "9901-2233",
        household: "Client X Household",
        creator: "System",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Asset Movement",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        description: "Full account transfer from Fidelity. Assets pending delivery.",
        transferHistory: [],
        activityLog: []
    },
    {
        id: "AM-5002",
        title: "Journal Request > $100k",
        clientName: "Richie Rich",
        accountNumber: "1000-0001",
        household: "Rich Family",
        creator: "Sarah Advisor",
        owner: "You",
        status: "Open",
        assignedTeam: "Asset Movement",
        priority: "Medium",
        createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
        description: "Internal journal to spouse's account.",
        transferHistory: [],
        activityLog: [
            { id: "a7", author: "You", message: "Reviewing relationship", timestamp: new Date(Date.now() - 1000 * 60).toISOString(), type: "note" }
        ]
    },

    // --- DIRECT BUSINESS ---
    {
        id: "DB-6001",
        title: "Annuity Application",
        clientName: "Retiree Rob",
        accountNumber: "N/A",
        household: "Rob Retirement",
        creator: "Paperwork Scan",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Direct Business",
        priority: "Low",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
        description: "Physical app received for Jackson National annuity.",
        transferHistory: [],
        activityLog: []
    },

    // --- ALTERNATIVE INVESTMENTS ---
    {
        id: "AI-7001",
        title: "Private Equity Sub Doc",
        clientName: "High Net Worth Individual",
        accountNumber: "8888-9999",
        household: "HNW Trust",
        creator: "Advisor",
        owner: "N/A",
        status: "Open",
        assignedTeam: "Alternative Investments",
        priority: "High",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
        description: "Subscription document for Blackstone BREIT. Needs accreditation check.",
        transferHistory: [],
        activityLog: []
    }
];

export default function TicketingPage() {
    const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS);
    const [selectedTicketId, setSelectedTicketId] = useState<string | undefined>(undefined);
    const [activeTab, setActiveTab] = useState("my-queue");
    const [selectedTeam, setSelectedTeam] = useState<Team>("Advisor Services");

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
            <div className="w-1/3 min-w-[300px] flex flex-col rounded-xl border bg-card shadow-sm">
                <div className="p-2 border-b">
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
                            title={`${selectedTeam} Unassigned`}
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
                            <h3 className="font-semibold text-lg">{selectedTeam} Activity</h3>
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
                    onCreate={handleCreateTicket}
                    onAssignToMe={handleAssignToMe}
                    onUnassign={handleUnassign}
                    onAddActivity={handleAddActivity}
                    onCloseTicket={handleCloseTicket}
                />
            </div>
        </div>
    );
}

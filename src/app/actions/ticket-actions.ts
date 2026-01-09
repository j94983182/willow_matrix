'use server';

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export type TicketStatus = "Open" | "Awaiting Input" | "Action Required" | "Completed" | "Closed";
export type Priority = "Low" | "Medium" | "High";
export type Team = "Advisor Services" | "Compliance" | "Operations" | "Principal Review Desk" | "Direct Business" | "Alternative Investments" | "Asset Movement" | "Other";

export async function getTickets() {
    try {
        const tickets = await db.ticket.findMany({
            include: {
                activityLog: true,
                transferHistory: true,
            },
            orderBy: {
                updatedAt: 'desc',
            },
        });
        return { success: true, data: tickets };
    } catch (error) {
        console.error("Failed to fetch tickets:", error);
        return { success: false, error: "Failed to fetch tickets" };
    }
}

export async function createTicket(data: {
    title: string;
    clientName?: string;
    accountNumber?: string; // Optional per recent user requests on other pages, but good to have in schema
    household?: string;
    description?: string;
    priority: Priority;
}) {
    try {
        const newTicket = await db.ticket.create({
            data: {
                title: data.title,
                clientName: data.clientName,
                accountNumber: data.accountNumber,
                household: data.household,
                description: data.description,
                priority: data.priority,
                status: "Open",
                assignedTeam: "Unassigned",
                activityLog: {
                    create: {
                        author: "You",
                        message: "Created ticket",
                        type: "status_change",
                    },
                },
            },
        });
        revalidatePath("/tickets/home-office");
        return { success: true, data: newTicket };
    } catch (error) {
        console.error("Failed to create ticket:", error);
        return { success: false, error: "Failed to create ticket" };
    }
}

export async function updateTicketStatus(ticketId: string, status: TicketStatus, message?: string) {
    try {
        const ticket = await db.ticket.update({
            where: { id: ticketId },
            data: {
                status,
                activityLog: {
                    create: [
                        ...(message ? [{
                            author: "You",
                            message,
                            type: "note",
                        }] : []),
                        {
                            author: "You",
                            message: `Marked as ${status}`,
                            type: "status_change",
                        }
                    ]
                }
            },
        });
        revalidatePath("/tickets/home-office");
        return { success: true, data: ticket };
    } catch (error) {
        console.error("Failed to update ticket status:", error);
        return { success: false, error: "Failed to update ticket status" };
    }
}

export async function assignTicket(ticketId: string, team: string, owner: string = "N/A", reason?: string) { // owner defaults to N/A (unassigned in team) or "You"
    try {
        const ticket = await db.ticket.findUnique({ where: { id: ticketId } });
        if (!ticket) throw new Error("Ticket not found");

        const previousTeam = ticket.assignedTeam;

        const updatedTicket = await db.ticket.update({
            where: { id: ticketId },
            data: {
                assignedTeam: team,
                owner,
                transferHistory: {
                    create: {
                        fromTeam: previousTeam,
                        toTeam: team,
                        reason: reason,
                    }
                },
                activityLog: {
                    create: {
                        author: "You",
                        message: `Reassigned to ${team}${owner === 'You' ? ' (Self-assigned)' : ''}: "${reason ?? ''}"`,
                        type: "transfer",
                    }
                }
            },
        });
        revalidatePath("/tickets/home-office");
        return { success: true, data: updatedTicket };
    } catch (error) {
        console.error("Failed to assign ticket:", error);
        return { success: false, error: "Failed to assign ticket" };
    }
}

export async function addActivity(ticketId: string, message: string, type: "note" | "reply") {
    try {
        // If reply, typically status moves to 'Awaiting Input'
        const updateData: any = {
            activityLog: {
                create: {
                    author: "You",
                    message,
                    type,
                }
            }
        };

        if (type === 'reply') {
            updateData.status = 'Awaiting Input';
        }

        const ticket = await db.ticket.update({
            where: { id: ticketId },
            data: updateData,
        });
        revalidatePath("/tickets/home-office");
        return { success: true, data: ticket };
    } catch (error) {
        console.error("Failed to add activity:", error);
        return { success: false, error: "Failed to add activity" };
    }
}

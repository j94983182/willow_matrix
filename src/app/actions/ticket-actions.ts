'use server';

import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';

// Use a singleton for PrismaClient to avoid multiple instances in dev
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export type TicketStatus = 'Open' | 'Awaiting Input' | 'Action Required' | 'Completed' | 'Closed';
export type TicketPriority = 'Low' | 'Medium' | 'High';

export interface CreateTicketData {
  title: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  clientName?: string;
  accountNumber?: string;
  household?: string;
  assignedTeam?: string;
  owner?: string;
}

export interface UpdateTicketData extends Partial<CreateTicketData> {
  id: string;
}

export async function getTickets() {
  try {
    const tickets = await prisma.ticket.findMany({
      orderBy: { updatedAt: 'desc' },
    });
    return { success: true, data: tickets };
  } catch (error) {
    console.error('Failed to fetch tickets:', error);
    return { success: false, error: 'Failed to fetch tickets' };
  }
}

export async function createTicket(data: CreateTicketData) {
  try {
    const ticket = await prisma.ticket.create({
      data: {
        ...data,
        status: data.status || 'Open',
        priority: data.priority || 'Medium',
        assignedTeam: data.assignedTeam || 'Unassigned',
      },
    });
    revalidatePath('/tickets');
    return { success: true, data: ticket };
  } catch (error) {
    console.error('Failed to create ticket:', error);
    return { success: false, error: 'Failed to create ticket' };
  }
}

export async function updateTicket(data: UpdateTicketData) {
  try {
    const { id, ...updateData } = data;
    const ticket = await prisma.ticket.update({
      where: { id },
      data: updateData,
    });
    revalidatePath('/tickets');
    return { success: true, data: ticket };
  } catch (error) {
    console.error('Failed to update ticket:', error);
    return { success: false, error: 'Failed to update ticket' };
  }
}

export async function deleteTicket(id: string) {
  try {
    await prisma.ticket.delete({
      where: { id },
    });
    revalidatePath('/tickets');
    return { success: true };
  } catch (error) {
    console.error('Failed to delete ticket:', error);
    return { success: false, error: 'Failed to delete ticket' };
  }
}

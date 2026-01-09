import { getTickets } from '@/app/actions/ticket-actions';
import { TicketTable } from '@/components/tickets/TicketTable';
import { CreateTicketDialog } from '@/components/tickets/CreateTicketDialog';

export const dynamic = 'force-dynamic';

export default async function TicketsPage() {
  const { data: rawTickets } = await getTickets();

  // Serialize dates to strings to avoid "Only plain objects..." warning
  const tickets = (rawTickets || []).map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Tickets</h2>
        <div className="flex items-center space-x-2">
          <CreateTicketDialog />
        </div>
      </div>
      <div className="hidden h-full flex-1 flex-col space-y-8 md:flex">
        <TicketTable tickets={tickets} />
      </div>
    </div>
  );
}

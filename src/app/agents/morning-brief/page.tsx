
'use client';

import { useState } from 'react';
import { Client } from './services/crm-service';
import { ClientSearch } from './components/ClientSearch';
import { BriefDashboard } from './components/BriefDashboard';
import { LayoutGrid, Sparkles } from 'lucide-react';

export default function MorningBriefPage() {
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);

    return (
        <div className="h-full w-full p-6 pt-16 overflow-hidden">
            <div className="h-full max-w-[1800px] mx-auto grid grid-cols-12 gap-6">

                {/* Left Sidebar: Search & List */}
                <div className="col-span-12 md:col-span-4 xl:col-span-3 h-full bg-card/50 border border-white/5 rounded-3xl p-4 shadow-sm backdrop-blur-sm">
                    <ClientSearch
                        onSelectClient={setSelectedClient}
                        activeClientId={selectedClient?.id}
                    />
                </div>

                {/* Right Content: Brief Dashboard */}
                <div className="col-span-12 md:col-span-8 xl:col-span-9 h-full min-h-0">
                    {selectedClient ? (
                        <BriefDashboard client={selectedClient} />
                    ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-center space-y-6 text-muted-foreground border border-dashed border-border rounded-3xl bg-muted/10">
                            <div className="w-24 h-24 rounded-3xl bg-amber-500/10 flex items-center justify-center">
                                <Sparkles className="w-10 h-10 text-amber-500" />
                            </div>
                            <div className="max-w-md px-8">
                                <h3 className="text-xl font-semibold text-foreground mb-2">Ready to Prep</h3>
                                <p>Select a client from your schedule or search for anyone to generate an instant AI briefing.</p>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

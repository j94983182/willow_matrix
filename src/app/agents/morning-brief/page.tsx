
'use client';

import { useState } from 'react';
import { MeetingPrepCard } from './components/MeetingPrepCard';
import { AccountPositionsCard } from './components/AccountPositionsCard';
import { Account, Position, getAccountPositions } from './services/crm-service';

export default function MorningBriefPage() {
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [positions, setPositions] = useState<Position[]>([]);
    const [loadingPositions, setLoadingPositions] = useState(false);
    const [clientViewMode, setClientViewMode] = useState(false);

    const handleAccountSelect = async (account: Account) => {
        // If clicking same account, toggle off
        if (selectedAccount?.id === account.id) {
            setSelectedAccount(null);
            setPositions([]);
            return;
        }

        setSelectedAccount(account);
        setLoadingPositions(true);
        try {
            const data = await getAccountPositions(account.id);
            setPositions(data);
        } catch (error) {
            console.error("Failed to load positions", error);
            setPositions([]);
        } finally {
            setLoadingPositions(false);
        }
    };

    return (
        <div className="w-full p-6 pt-16 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" style={{ height: 'calc(100vh - 48px - 3rem)' }}>
            <div className="max-w-[1800px] mx-auto flex gap-6 items-start">

                {/* Left Column: Meeting Prep Card */}
                <div className="w-full md:w-[400px] xl:w-[450px] shrink-0">
                    <MeetingPrepCard
                        onAccountSelect={handleAccountSelect}
                        selectedAccountId={selectedAccount?.id}
                        clientViewMode={clientViewMode}
                    />
                </div>

                {/* Right Content: Account Positions */}
                <div className="flex-1 hidden md:block">
                    {selectedAccount ? (
                        <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                            <AccountPositionsCard
                                account={selectedAccount}
                                positions={positions}
                                onClose={() => setSelectedAccount(null)}
                                clientViewMode={clientViewMode}
                                onClientViewToggle={() => setClientViewMode(!clientViewMode)}
                            />
                        </div>
                    ) : (
                        <div className="border-l border-white/5 border-dashed ml-4 opacity-30 rounded-3xl bg-muted/5 flex items-center justify-center text-muted-foreground text-sm min-h-[300px]">
                            Select an account to view details
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}


'use client';

import { useState } from 'react';
import { MeetingPrepCard } from './components/MeetingPrepCard';
import { AccountPositionsCard } from './components/AccountPositionsCard';
import { Account, Position, getAccountPositions } from './services/crm-service';

export default function MorningBriefPage() {
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [positions, setPositions] = useState<Position[]>([]);
    const [loadingPositions, setLoadingPositions] = useState(false);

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
        <div className="h-full w-full p-6 pt-16 overflow-hidden">
            <div className="h-full max-w-[1800px] mx-auto flex gap-6">

                {/* Left Column: Meeting Prep Card */}
                <div className="w-full md:w-[400px] xl:w-[450px] shrink-0 h-full">
                    <MeetingPrepCard
                        onAccountSelect={handleAccountSelect}
                        selectedAccountId={selectedAccount?.id}
                    />
                </div>

                {/* Right Content: Account Positions */}
                <div className="flex-1 h-full min-h-0 hidden md:block">
                    {selectedAccount ? (
                        <div className="h-full animate-in fade-in slide-in-from-left-4 duration-300">
                            <AccountPositionsCard
                                account={selectedAccount}
                                positions={positions}
                                onClose={() => setSelectedAccount(null)}
                            />
                        </div>
                    ) : (
                        <div className="h-full border-l border-white/5 border-dashed ml-4 opacity-30 rounded-3xl bg-muted/5 flex items-center justify-center text-muted-foreground text-sm">
                            Select an account to view details
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

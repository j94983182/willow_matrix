'use client';

import { useReminders } from '@/contexts/reminders-context';
import { ReminderList } from '@/components/reminders/reminder-list';
import { Bot } from 'lucide-react';

export default function RemindersPage() {
    const { reminders, toggleReminder, completedCount, totalCount } = useReminders();

    // Calculate Progress
    const progressPercentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* Header */}
                <div className="text-center space-y-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-primary/10 text-primary mb-2">
                        <Bot className="w-8 h-8" />
                    </div>
                    <h1 className="text-4xl font-bold tracking-tight">Reminders Agent</h1>
                </div>

                {/* Progress Bar */}
                <div className="max-w-xl mx-auto w-full space-y-2">
                    <div className="flex justify-between text-sm font-medium text-muted-foreground">
                        <span>Daily Progress</span>
                        <span>{progressPercentage}%</span>
                    </div>
                    <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-500 ease-out"
                            style={{ width: `${progressPercentage}%` }}
                        />
                    </div>
                </div>

                {/* Main Interaction Area */}
                <div className="pt-8">
                    <ReminderList reminders={reminders} onToggle={toggleReminder} />
                </div>
            </div>
        </div>
    );
}

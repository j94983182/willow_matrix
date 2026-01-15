
'use client';

import { MeetingPrepCard } from './components/MeetingPrepCard';

export default function MorningBriefPage() {
    return (
        <div className="h-full w-full p-6 pt-16 overflow-hidden">
            <div className="h-full max-w-[1800px] mx-auto flex gap-6">

                {/* Left Column: Meeting Prep Card */}
                <div className="w-full md:w-[400px] xl:w-[450px] shrink-0 h-full">
                    <MeetingPrepCard className="h-full bg-card/50 border border-white/5 backdrop-blur-sm" />
                </div>

                {/* Right Content: Empty for now (as requested) */}
                <div className="flex-1 h-full min-h-0 hidden md:block border-l border-white/5 border-dashed ml-4 opacity-30 rounded-3xl bg-muted/5">
                    {/* Placeholder for future content */}
                </div>

            </div>
        </div>
    );
}

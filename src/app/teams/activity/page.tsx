"use client";

import { Activity } from "lucide-react";

export default function ActivityPage() {
    return (
        <div className="container mx-auto py-10">
            <div className="flex flex-col items-center justify-center p-20 text-muted-foreground border-2 border-dashed rounded-xl">
                <Activity className="h-16 w-16 mb-4 opacity-50" />
                <h2 className="text-xl font-medium">Activity</h2>
                <p>Teams activity stream will appear here.</p>
            </div>
        </div>
    );
}

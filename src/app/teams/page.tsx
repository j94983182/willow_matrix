"use client";

import { Users } from "lucide-react";

export default function TeamsPage() {
    return (
        <div className="container mx-auto py-10">
            <div className="flex flex-col items-center justify-center p-20 text-muted-foreground border-2 border-dashed rounded-xl">
                <Users className="h-16 w-16 mb-4 opacity-50" />
                <h2 className="text-xl font-medium">Teams</h2>
                <p>Select a team from the sidebar.</p>
            </div>
        </div>
    );
}

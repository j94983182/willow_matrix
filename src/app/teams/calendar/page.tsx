"use client";

import { Calendar } from "lucide-react";

export default function CalendarPage() {
    return (
        <div className="container mx-auto py-10">
            <div className="flex flex-col items-center justify-center p-20 text-muted-foreground border-2 border-dashed rounded-xl">
                <Calendar className="h-16 w-16 mb-4 opacity-50" />
                <h2 className="text-xl font-medium">Calendar</h2>
                <p>Teams calendar will appear here.</p>
            </div>
        </div>
    );
}

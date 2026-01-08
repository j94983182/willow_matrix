"use client";

import { MessageSquare } from "lucide-react";

export default function ChatPage() {
    return (
        <div className="container mx-auto py-10">
            <div className="flex flex-col items-center justify-center p-20 text-muted-foreground border-2 border-dashed rounded-xl">
                <MessageSquare className="h-16 w-16 mb-4 opacity-50" />
                <h2 className="text-xl font-medium">Chat</h2>
                <p>Teams chat interface will appear here.</p>
            </div>
        </div>
    );
}

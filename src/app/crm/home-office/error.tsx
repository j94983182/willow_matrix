"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCcw } from "lucide-react";

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        console.error("CRM Page Error:", error);
    }, [error]);

    return (
        <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-background text-foreground animate-in fade-in zoom-in duration-300">
            <div className="flex flex-col items-center gap-4 text-center">
                <div className="rounded-full bg-red-100 p-4 dark:bg-red-900/20">
                    <AlertTriangle className="h-10 w-10 text-red-600 dark:text-red-400" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Something went wrong!</h2>
                <div className="max-w-[500px] rounded-lg border border-red-200 bg-red-50 p-4 font-mono text-sm text-red-800 dark:border-red-900/50 dark:bg-red-900/10 dark:text-red-300">
                    {error.message || "An unexpected error occurred while loading this page."}
                    {error.digest && (
                        <div className="mt-2 text-xs opacity-70">
                            Error Digest: {error.digest}
                        </div>
                    )}
                </div>
                <p className="text-muted-foreground">
                    We apologize for the inconvenience. Please try refreshing or checking your connection.
                </p>
            </div>
            <div className="flex gap-4">
                <Button onClick={() => window.location.reload()} variant="outline" className="gap-2">
                    <RefreshCcw className="h-4 w-4" />
                    Reload Page
                </Button>
                <Button onClick={() => reset()} className="gap-2">
                    Try Again
                </Button>
            </div>
        </div>
    );
}

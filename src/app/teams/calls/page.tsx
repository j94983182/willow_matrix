"use client";

import React, { useEffect, useState } from "react";
import { Loader2, AlertCircle, Phone, Video, RefreshCw, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { getGraphClient, SCOPES } from "@/lib/msal";
import { getOnlineMeetings } from "@/lib/graph-teams";

type OnlineMeeting = {
  id: string;
  subject: string;
  startDateTime: string;
  endDateTime: string;
  joinWebUrl: string;
  participants?: {
    organizer?: { upn: string; identity?: { user?: { displayName: string } } };
    attendees?: { upn: string; identity?: { user?: { displayName: string } } }[];
  };
};

export default function TeamsCallsPage() {
  const [meetings, setMeetings] = useState<OnlineMeeting[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMeetings = async () => {
    setLoading(true);
    setError(null);
    try {
      const client = await getGraphClient(SCOPES.teams);
      const response = await getOnlineMeetings(client);
      setMeetings(response.value || []);
      setConnected(true);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load meetings.");
    } finally {
      setLoading(false);
    }
  };

  if (!connected && !loading && !error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-2">
          <Phone className="w-8 h-8 text-muted-foreground opacity-50" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Calls & Meetings</h2>
        <p className="text-sm text-muted-foreground text-center max-w-sm">
          Connect your Microsoft 365 account to view your meetings and calls.
        </p>
        <button
          onClick={fetchMeetings}
          className="px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Connect to Teams
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
        <div className="bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 p-4 rounded-lg flex items-center gap-3 max-w-md border border-red-100 dark:border-red-900/50">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
        <button onClick={fetchMeetings} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Retry</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div className="px-5 py-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Phone className="w-5 h-5 text-muted-foreground" />
          <h1 className="text-sm font-semibold text-foreground">Calls & Meetings</h1>
        </div>
        <button onClick={fetchMeetings} className="p-1.5 hover:bg-muted rounded">
          <RefreshCw className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Loader2 className="animate-spin mr-2 h-5 w-5" />
            Loading meetings...
          </div>
        ) : meetings.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
            <Video className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">No recent meetings</p>
            <p className="text-xs mt-1 text-muted-foreground/60">Online meetings you create or join will appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {meetings.map((meeting) => (
              <div key={meeting.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/20 transition-colors">
                <div className="h-9 w-9 rounded-full bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0">
                  <Video className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {meeting.subject || "Untitled Meeting"}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {meeting.startDateTime && (
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(meeting.startDateTime), "MMM d, h:mm a")}
                      </span>
                    )}
                    {meeting.participants?.organizer?.identity?.user?.displayName && (
                      <span className="text-xs text-muted-foreground">
                        · {meeting.participants.organizer.identity.user.displayName}
                      </span>
                    )}
                  </div>
                </div>
                {meeting.joinWebUrl && (
                  <a
                    href={meeting.joinWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity shrink-0"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Join
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

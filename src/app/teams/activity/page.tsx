"use client";

import React, { useEffect, useState } from "react";
import { Loader2, AlertCircle, Activity, MessageSquare, Calendar, RefreshCw } from "lucide-react";
import { format, isToday, isYesterday, startOfDay, endOfDay } from "date-fns";
import { getGraphClient, SCOPES } from "@/lib/msal";
import { listChats, getCalendarEvents } from "@/lib/graph-teams";

type ActivityItem = {
  id: string;
  type: "chat" | "calendar";
  title: string;
  subtitle: string;
  timestamp: string;
  meta?: string;
};

function formatActivityTime(dateStr: string) {
  const date = new Date(dateStr);
  if (isToday(date)) return format(date, "h:mm a");
  if (isYesterday(date)) return "Yesterday, " + format(date, "h:mm a");
  return format(date, "MMM d, h:mm a");
}

export default function TeamsActivity() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = async () => {
    setLoading(true);
    setError(null);
    try {
      const client = await getGraphClient(SCOPES.teams);

      const now = new Date();
      const todayStart = startOfDay(now).toISOString();
      const todayEnd = endOfDay(now).toISOString();

      const [chatsResponse, calendarResponse] = await Promise.all([
        listChats(client),
        getCalendarEvents(client, todayStart, todayEnd),
      ]);

      const chatItems: ActivityItem[] = (chatsResponse.value || [])
        .filter((c: any) => c.lastMessagePreview)
        .slice(0, 15)
        .map((chat: any) => ({
          id: `chat-${chat.id}`,
          type: "chat" as const,
          title: chat.topic || (chat.members || []).map((m: any) => m.displayName).filter(Boolean).join(", ") || "Chat",
          subtitle: chat.lastMessagePreview?.body?.content?.replace(/<[^>]*>/g, "") || "",
          timestamp: chat.lastMessagePreview?.createdDateTime || chat.createdDateTime,
          meta: chat.lastMessagePreview?.from?.user?.displayName,
        }));

      const calendarItems: ActivityItem[] = (calendarResponse.value || []).map((event: any) => ({
        id: `cal-${event.id}`,
        type: "calendar" as const,
        title: event.subject,
        subtitle: `${format(new Date(event.start.dateTime), "h:mm a")} – ${format(new Date(event.end.dateTime), "h:mm a")}`,
        timestamp: event.start.dateTime,
        meta: event.organizer?.emailAddress?.name,
      }));

      const combined = [...chatItems, ...calendarItems].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      setItems(combined);
      setConnected(true);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load activity.");
    } finally {
      setLoading(false);
    }
  };

  if (!connected && !loading && !error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-2">
          <Activity className="w-8 h-8 text-muted-foreground opacity-50" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Teams Activity</h2>
        <p className="text-sm text-muted-foreground text-center max-w-sm">
          Connect your Microsoft 365 account to view your activity feed.
        </p>
        <button
          onClick={fetchActivity}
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
        <button onClick={fetchActivity} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Retry</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div className="px-5 py-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-muted-foreground" />
          <h1 className="text-sm font-semibold text-foreground">Activity</h1>
        </div>
        <button onClick={fetchActivity} className="p-1.5 hover:bg-muted rounded">
          <RefreshCw className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Loader2 className="animate-spin mr-2 h-5 w-5" />
            Loading activity...
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
            <Activity className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">No recent activity</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <div key={item.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-muted/20 transition-colors">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                  item.type === "chat"
                    ? "bg-blue-500/10 text-blue-500"
                    : "bg-emerald-500/10 text-emerald-500"
                }`}>
                  {item.type === "chat" ? <MessageSquare className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                      {formatActivityTime(item.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {item.meta && <span className="font-medium">{item.meta}: </span>}
                    {item.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Loader2, AlertCircle, Calendar, Clock, MapPin, Video, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, isToday, isSameDay } from "date-fns";
import { getGraphClient, SCOPES } from "@/lib/msal";
import { getCalendarEvents } from "@/lib/graph-teams";

type CalendarEvent = {
  id: string;
  subject: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  location?: { displayName: string };
  organizer?: { emailAddress: { name: string; address: string } };
  isOnlineMeeting: boolean;
  onlineMeeting?: { joinUrl: string };
  attendees?: { emailAddress: { name: string; address: string }; status: { response: string } }[];
};

export default function TeamsCalendar() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  const fetchEvents = async (start: Date) => {
    setLoading(true);
    setError(null);
    try {
      const client = await getGraphClient(SCOPES.teams);
      const end = endOfWeek(start, { weekStartsOn: 1 });
      const response = await getCalendarEvents(
        client,
        start.toISOString(),
        end.toISOString()
      );
      setEvents(response.value || []);
      setConnected(true);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load calendar.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (connected) fetchEvents(weekStart);
  }, [weekStart, connected]);

  const goToPrevWeek = () => setWeekStart((w) => subWeeks(w, 1));
  const goToNextWeek = () => setWeekStart((w) => addWeeks(w, 1));
  const goToToday = () => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  // Group events by day
  const days: { date: Date; events: CalendarEvent[] }[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    const dayEvents = events.filter((e) =>
      isSameDay(new Date(e.start.dateTime), date)
    );
    days.push({ date, events: dayEvents });
  }

  if (!connected && !loading && !error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-2">
          <Calendar className="w-8 h-8 text-muted-foreground opacity-50" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Teams Calendar</h2>
        <p className="text-sm text-muted-foreground text-center max-w-sm">
          Connect your Microsoft 365 account to view your calendar events.
        </p>
        <button
          onClick={() => fetchEvents(weekStart)}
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
        <button onClick={() => fetchEvents(weekStart)} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Retry</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-muted-foreground" />
          <h1 className="text-sm font-semibold text-foreground">
            {format(weekStart, "MMM d")} – {format(endOfWeek(weekStart, { weekStartsOn: 1 }), "MMM d, yyyy")}
          </h1>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={goToToday} className="px-3 py-1.5 text-xs font-medium bg-muted/50 hover:bg-muted rounded-md text-foreground">
            Today
          </button>
          <button onClick={goToPrevWeek} className="p-1.5 hover:bg-muted rounded">
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <button onClick={goToNextWeek} className="p-1.5 hover:bg-muted rounded">
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
          <button onClick={() => fetchEvents(weekStart)} className="p-1.5 hover:bg-muted rounded ml-1">
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Loader2 className="animate-spin mr-2 h-5 w-5" />
            Loading calendar...
          </div>
        ) : (
          <div className="divide-y divide-border">
            {days.map(({ date, events: dayEvents }) => (
              <div key={date.toISOString()} className="flex">
                {/* Day label */}
                <div className={`w-24 shrink-0 p-3 text-center border-r ${isToday(date) ? "bg-primary/5" : ""}`}>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                    {format(date, "EEE")}
                  </div>
                  <div className={`text-lg font-semibold mt-0.5 ${isToday(date) ? "text-primary" : "text-foreground"}`}>
                    {format(date, "d")}
                  </div>
                </div>

                {/* Events */}
                <div className="flex-1 p-2 min-h-[80px]">
                  {dayEvents.length === 0 ? (
                    <div className="flex items-center h-full px-3">
                      <span className="text-xs text-muted-foreground/50">No events</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {dayEvents.map((event) => (
                        <div
                          key={event.id}
                          className="flex items-start gap-3 px-3 py-2 rounded-lg bg-card/50 hover:bg-muted/30 transition-colors border border-border/50"
                        >
                          <div className="w-1 h-full min-h-[32px] rounded-full bg-primary shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{event.subject}</p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(event.start.dateTime), "h:mm a")} – {format(new Date(event.end.dateTime), "h:mm a")}
                              </span>
                              {event.location?.displayName && (
                                <span className="flex items-center gap-1 truncate">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {event.location.displayName}
                                </span>
                              )}
                            </div>
                          </div>
                          {event.isOnlineMeeting && event.onlineMeeting?.joinUrl && (
                            <a
                              href={event.onlineMeeting.joinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity shrink-0"
                            >
                              <Video className="w-3 h-3" />
                              Join
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

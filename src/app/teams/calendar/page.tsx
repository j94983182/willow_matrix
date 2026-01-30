"use client";

import React, { useState, useMemo } from "react";
import {
  Loader2, AlertCircle, Calendar, Clock, MapPin, Video,
  RefreshCw, ChevronLeft, ChevronRight, Users
} from "lucide-react";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, isSameDay, isSameMonth,
  isToday, eachDayOfInterval
} from "date-fns";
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

const EVENT_COLORS = [
  "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20",
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/20",
  "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20",
  "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
  "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
];

const EVENT_DOT_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
];

function eventColor(subject: string): number {
  let hash = 0;
  for (let i = 0; i < subject.length; i++) hash = subject.charCodeAt(i) + ((hash << 5) - hash);
  return Math.abs(hash) % EVENT_COLORS.length;
}

// --- Mock data ---
function createMockEvents(): CalendarEvent[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  return [
    {
      id: "ev-1",
      subject: "Leadership Sync",
      start: { dateTime: new Date(y, m, d, 9, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d, 9, 30).toISOString(), timeZone: "UTC" },
      location: { displayName: "Conference Room A" },
      organizer: { emailAddress: { name: "Sarah Mitchell", address: "sarah@company.com" } },
      isOnlineMeeting: true,
      onlineMeeting: { joinUrl: "#" },
      attendees: [
        { emailAddress: { name: "Sarah Mitchell", address: "sarah@company.com" }, status: { response: "accepted" } },
        { emailAddress: { name: "James Park", address: "james@company.com" }, status: { response: "accepted" } },
      ],
    },
    {
      id: "ev-2",
      subject: "Sprint Planning",
      start: { dateTime: new Date(y, m, d, 11, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d, 12, 0).toISOString(), timeZone: "UTC" },
      organizer: { emailAddress: { name: "Marcus Johnson", address: "marcus@company.com" } },
      isOnlineMeeting: true,
      onlineMeeting: { joinUrl: "#" },
      attendees: [
        { emailAddress: { name: "Marcus Johnson", address: "marcus@company.com" }, status: { response: "accepted" } },
        { emailAddress: { name: "Lisa Chen", address: "lisa@company.com" }, status: { response: "tentative" } },
        { emailAddress: { name: "Emily Rodriguez", address: "emily@company.com" }, status: { response: "accepted" } },
      ],
    },
    {
      id: "ev-3",
      subject: "1:1 with Manager",
      start: { dateTime: new Date(y, m, d, 14, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d, 14, 30).toISOString(), timeZone: "UTC" },
      location: { displayName: "Office 204" },
      organizer: { emailAddress: { name: "David Kim", address: "david@company.com" } },
      isOnlineMeeting: false,
      attendees: [],
    },
    {
      id: "ev-4",
      subject: "Design Review",
      start: { dateTime: new Date(y, m, d + 1, 10, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d + 1, 11, 0).toISOString(), timeZone: "UTC" },
      organizer: { emailAddress: { name: "Aisha Patel", address: "aisha@company.com" } },
      isOnlineMeeting: true,
      onlineMeeting: { joinUrl: "#" },
      attendees: [
        { emailAddress: { name: "Aisha Patel", address: "aisha@company.com" }, status: { response: "accepted" } },
      ],
    },
    {
      id: "ev-5",
      subject: "Client Demo",
      start: { dateTime: new Date(y, m, d + 2, 15, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d + 2, 16, 0).toISOString(), timeZone: "UTC" },
      location: { displayName: "Main Boardroom" },
      organizer: { emailAddress: { name: "Ryan Cooper", address: "ryan@company.com" } },
      isOnlineMeeting: true,
      onlineMeeting: { joinUrl: "#" },
      attendees: [
        { emailAddress: { name: "Ryan Cooper", address: "ryan@company.com" }, status: { response: "accepted" } },
        { emailAddress: { name: "Sarah Mitchell", address: "sarah@company.com" }, status: { response: "accepted" } },
      ],
    },
    {
      id: "ev-6",
      subject: "Team Standup",
      start: { dateTime: new Date(y, m, d - 1, 9, 15).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d - 1, 9, 30).toISOString(), timeZone: "UTC" },
      organizer: { emailAddress: { name: "James Park", address: "james@company.com" } },
      isOnlineMeeting: true,
      onlineMeeting: { joinUrl: "#" },
      attendees: [],
    },
    {
      id: "ev-7",
      subject: "Quarterly Review Prep",
      start: { dateTime: new Date(y, m, d + 4, 13, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d + 4, 14, 30).toISOString(), timeZone: "UTC" },
      location: { displayName: "Virtual" },
      organizer: { emailAddress: { name: "Emily Rodriguez", address: "emily@company.com" } },
      isOnlineMeeting: true,
      onlineMeeting: { joinUrl: "#" },
      attendees: [
        { emailAddress: { name: "Emily Rodriguez", address: "emily@company.com" }, status: { response: "accepted" } },
        { emailAddress: { name: "David Kim", address: "david@company.com" }, status: { response: "accepted" } },
        { emailAddress: { name: "Marcus Johnson", address: "marcus@company.com" }, status: { response: "tentative" } },
      ],
    },
    {
      id: "ev-8",
      subject: "Lunch & Learn: AI Tools",
      start: { dateTime: new Date(y, m, d + 3, 12, 0).toISOString(), timeZone: "UTC" },
      end: { dateTime: new Date(y, m, d + 3, 13, 0).toISOString(), timeZone: "UTC" },
      location: { displayName: "Cafeteria" },
      organizer: { emailAddress: { name: "Lisa Chen", address: "lisa@company.com" } },
      isOnlineMeeting: false,
      attendees: [],
    },
  ];
}

export default function TeamsCalendar() {
  const [events, setEvents] = useState<CalendarEvent[]>(createMockEvents);
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const client = await getGraphClient(SCOPES.teams);
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);
      const response = await getCalendarEvents(
        client,
        monthStart.toISOString(),
        monthEnd.toISOString()
      );
      setEvents(response.value || []);
      setConnected(true);
    } catch (err: any) {
      console.error(err);
      setConnected(true);
    } finally {
      setLoading(false);
    }
  };

  const goToPrevMonth = () => setCurrentMonth((m) => subMonths(m, 1));
  const goToNextMonth = () => setCurrentMonth((m) => addMonths(m, 1));
  const goToToday = () => {
    setCurrentMonth(new Date());
    setSelectedDate(new Date());
  };

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [currentMonth]);

  const eventsForDay = (date: Date) =>
    events.filter((e) => isSameDay(new Date(e.start.dateTime), date));

  const selectedEvents = useMemo(
    () => eventsForDay(selectedDate).sort(
      (a, b) => new Date(a.start.dateTime).getTime() - new Date(b.start.dateTime).getTime()
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDate, events]
  );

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
          onClick={fetchEvents}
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
        <button onClick={fetchEvents} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div
      className="flex w-full bg-background overflow-hidden -mx-6 -mb-6"
      style={{ height: "calc(100vh - var(--hh, 48px) - 1.5rem)" }}
    >
      {/* Left: Monthly Calendar */}
      <div className="w-[420px] flex flex-col bg-card rounded-xl m-2 mr-0 shadow-sm shrink-0">
        {/* Month Header */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-semibold text-foreground">
              {format(currentMonth, "MMMM yyyy")}
            </h1>
            <div className="flex items-center gap-0.5">
              <button
                onClick={goToToday}
                className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors mr-1"
              >
                Today
              </button>
              <button onClick={goToPrevMonth} className="p-1 hover:bg-muted/50 rounded-md transition-colors">
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              <button onClick={goToNextMonth} className="p-1 hover:bg-muted/50 rounded-md transition-colors">
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
              <button onClick={fetchEvents} className="p-1 hover:bg-muted/50 rounded-md transition-colors ml-1" title="Refresh">
                <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 px-4">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div key={day} className="text-center text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wider py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 px-4 pb-4 flex-1">
          {calendarDays.map((day) => {
            const dayEvents = eventsForDay(day);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isSelected = isSameDay(day, selectedDate);
            const today = isToday(day);

            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`
                  relative flex flex-col items-center py-2 rounded-lg transition-all duration-150
                  ${isCurrentMonth ? "text-foreground" : "text-muted-foreground/30"}
                  ${isSelected ? "bg-primary/10 dark:bg-primary/15" : "hover:bg-muted/40"}
                `}
              >
                <span className={`
                  text-sm tabular-nums leading-none
                  ${today
                    ? "bg-primary text-primary-foreground w-7 h-7 rounded-full flex items-center justify-center font-semibold"
                    : isSelected ? "font-semibold" : "font-normal"
                  }
                `}>
                  {format(day, "d")}
                </span>

                {dayEvents.length > 0 && (
                  <div className="flex items-center gap-0.5 mt-1.5">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div key={ev.id} className={`w-1.5 h-1.5 rounded-full ${EVENT_DOT_COLORS[eventColor(ev.subject)]}`} />
                    ))}
                    {dayEvents.length > 3 && (
                      <span className="text-[8px] text-muted-foreground ml-0.5">+{dayEvents.length - 3}</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Upcoming */}
        <div className="border-t border-border/10 px-5 py-3 mt-auto">
          <p className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-wider mb-2">Upcoming</p>
          <div className="space-y-1.5 max-h-[140px] overflow-y-auto">
            {events
              .filter((e) => new Date(e.start.dateTime) >= new Date())
              .sort((a, b) => new Date(a.start.dateTime).getTime() - new Date(b.start.dateTime).getTime())
              .slice(0, 4)
              .map((ev) => {
                const colorIdx = eventColor(ev.subject);
                return (
                  <button
                    key={ev.id}
                    onClick={() => setSelectedDate(new Date(ev.start.dateTime))}
                    className="flex items-center gap-2.5 w-full text-left px-2 py-1.5 rounded-md hover:bg-muted/30 transition-colors"
                  >
                    <div className={`w-1 h-8 rounded-full ${EVENT_DOT_COLORS[colorIdx]} shrink-0`} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{ev.subject}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {format(new Date(ev.start.dateTime), "EEE, MMM d")} &middot; {format(new Date(ev.start.dateTime), "h:mm a")}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Right: Selected Day */}
      <div className="flex-1 flex flex-col bg-card rounded-xl m-2 ml-2 shadow-sm min-w-0">
        <div className="px-6 py-4">
          <div className="flex items-center gap-3">
            <div className={`
              h-12 w-12 rounded-xl flex flex-col items-center justify-center shrink-0
              ${isToday(selectedDate) ? "bg-primary text-primary-foreground" : "bg-muted/50 text-foreground"}
            `}>
              <span className="text-[9px] font-semibold uppercase tracking-wider leading-none mt-0.5">
                {format(selectedDate, "EEE")}
              </span>
              <span className="text-lg font-bold leading-none mt-0.5">
                {format(selectedDate, "d")}
              </span>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {format(selectedDate, "EEEE, MMMM d")}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {selectedEvents.length === 0
                  ? "No events scheduled"
                  : `${selectedEvents.length} event${selectedEvents.length === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {loading ? (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Loader2 className="animate-spin mr-2 h-4 w-4" />
              <span className="text-sm">Loading events...</span>
            </div>
          ) : selectedEvents.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
              <Calendar className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm font-medium">No events</p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                {isToday(selectedDate) ? "Your day is clear" : "Nothing scheduled for this day"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedEvents.map((event) => {
                const colorIdx = eventColor(event.subject);
                const startTime = new Date(event.start.dateTime);
                const endTime = new Date(event.end.dateTime);
                const durationMins = Math.round((endTime.getTime() - startTime.getTime()) / 60000);
                const durationStr = durationMins >= 60
                  ? `${Math.floor(durationMins / 60)}h${durationMins % 60 > 0 ? ` ${durationMins % 60}m` : ""}`
                  : `${durationMins}m`;

                return (
                  <div key={event.id} className={`relative rounded-xl border p-4 transition-all ${EVENT_COLORS[colorIdx]}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold leading-tight">{event.subject}</h3>

                        <div className="flex items-center gap-3 mt-2.5 flex-wrap">
                          <span className="flex items-center gap-1.5 text-xs opacity-80">
                            <Clock className="w-3 h-3" />
                            {format(startTime, "h:mm a")} &ndash; {format(endTime, "h:mm a")}
                            <span className="text-[10px] opacity-60">({durationStr})</span>
                          </span>
                          {event.location?.displayName && (
                            <span className="flex items-center gap-1.5 text-xs opacity-80">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {event.location.displayName}
                            </span>
                          )}
                        </div>

                        {event.organizer && (
                          <p className="text-[11px] opacity-60 mt-2">
                            Organized by {event.organizer.emailAddress.name}
                          </p>
                        )}

                        {event.attendees && event.attendees.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-3">
                            <Users className="w-3 h-3 opacity-50" />
                            <div className="flex items-center -space-x-1.5">
                              {event.attendees.slice(0, 4).map((att, i) => (
                                <div
                                  key={i}
                                  className="w-6 h-6 rounded-full bg-background/60 border border-background/80 flex items-center justify-center text-[8px] font-bold uppercase"
                                  title={att.emailAddress.name}
                                >
                                  {att.emailAddress.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                                </div>
                              ))}
                              {event.attendees.length > 4 && (
                                <div className="w-6 h-6 rounded-full bg-background/40 border border-background/80 flex items-center justify-center text-[8px] font-medium">
                                  +{event.attendees.length - 4}
                                </div>
                              )}
                            </div>
                            <span className="text-[10px] opacity-50 ml-1">
                              {event.attendees.length} attendee{event.attendees.length === 1 ? "" : "s"}
                            </span>
                          </div>
                        )}
                      </div>

                      {event.isOnlineMeeting && event.onlineMeeting?.joinUrl && (
                        <a
                          href={event.onlineMeeting.joinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity shrink-0"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Join
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

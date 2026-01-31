"use client";

import React, { useState, useMemo } from "react";
import {
  Loader2, AlertCircle, Calendar, Clock, MapPin, Video,
  RefreshCw, ChevronLeft, ChevronRight, Users, Plus
} from "lucide-react";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, addWeeks, subWeeks, addDays,
  isSameDay, isSameMonth,
  isToday, eachDayOfInterval, startOfDay, setHours
} from "date-fns";
import { getGraphClient, SCOPES } from "@/lib/msal";
import { getCalendarEvents } from "@/lib/graph-teams";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose
} from "@/components/ui/dialog";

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
  { bg: "bg-blue-500/15", text: "text-blue-700 dark:text-blue-300", border: "border-l-blue-500", dot: "bg-blue-500" },
  { bg: "bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300", border: "border-l-emerald-500", dot: "bg-emerald-500" },
  { bg: "bg-violet-500/15", text: "text-violet-700 dark:text-violet-300", border: "border-l-violet-500", dot: "bg-violet-500" },
  { bg: "bg-amber-500/15", text: "text-amber-700 dark:text-amber-300", border: "border-l-amber-500", dot: "bg-amber-500" },
  { bg: "bg-rose-500/15", text: "text-rose-700 dark:text-rose-300", border: "border-l-rose-500", dot: "bg-rose-500" },
  { bg: "bg-cyan-500/15", text: "text-cyan-700 dark:text-cyan-300", border: "border-l-cyan-500", dot: "bg-cyan-500" },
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
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');

  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('10:00');
  const [newLocation, setNewLocation] = useState('');
  const [newIsOnline, setNewIsOnline] = useState(false);

  const openAddEvent = (date?: Date, hour?: number) => {
    const d = date || selectedDate;
    setNewDate(format(d, 'yyyy-MM-dd'));
    if (hour !== undefined) {
      setNewStartTime(`${String(hour).padStart(2, '0')}:00`);
      setNewEndTime(`${String(hour + 1).padStart(2, '0')}:00`);
    } else {
      setNewStartTime('09:00');
      setNewEndTime('10:00');
    }
    setNewTitle('');
    setNewLocation('');
    setNewIsOnline(false);
    setShowAddEvent(true);
  };

  const handleAddEvent = () => {
    if (!newTitle.trim() || !newDate) return;
    const [y, m2, d2] = newDate.split('-').map(Number);
    const [sh, sm] = newStartTime.split(':').map(Number);
    const [eh, em] = newEndTime.split(':').map(Number);
    const newEvent: CalendarEvent = {
      id: `ev-${Date.now()}`,
      subject: newTitle.trim(),
      start: { dateTime: new Date(y, m2 - 1, d2, sh, sm).toISOString(), timeZone: 'UTC' },
      end: { dateTime: new Date(y, m2 - 1, d2, eh, em).toISOString(), timeZone: 'UTC' },
      location: newLocation ? { displayName: newLocation } : undefined,
      isOnlineMeeting: newIsOnline,
      onlineMeeting: newIsOnline ? { joinUrl: '#' } : undefined,
      attendees: [],
    };
    setEvents(prev => [...prev, newEvent]);
    setShowAddEvent(false);
  };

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
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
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

  // Week view days
  const weekDays = useMemo(() => {
    const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
  }, [selectedDate]);

  // Hours for the schedule grid (7am - 7pm)
  const scheduleHours = Array.from({ length: 13 }, (_, i) => i + 7);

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
      {/* Left Sidebar: Mini Calendar + Upcoming */}
      <div className="w-[260px] flex flex-col bg-card rounded-xl m-2 mr-0 shrink-0">
        {/* Mini Calendar */}
        <div className="px-3 pt-3 pb-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-semibold text-foreground">
              {format(currentMonth, "MMMM yyyy")}
            </span>
            <div className="flex items-center gap-0.5">
              <button onClick={goToPrevMonth} className="p-0.5 hover:bg-muted/50 rounded transition-colors">
                <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
              <button onClick={goToNextMonth} className="p-0.5 hover:bg-muted/50 rounded transition-colors">
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-0.5">
            {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
              <div key={i} className="text-center text-[10px] font-medium text-muted-foreground/50 py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7">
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
                    relative flex flex-col items-center justify-center h-7 rounded transition-all text-[11px]
                    ${isCurrentMonth ? "text-foreground" : "text-muted-foreground/25"}
                    ${isSelected && !today ? "bg-blue-500/15 font-semibold" : ""}
                    ${!isSelected && !today ? "hover:bg-muted/40" : ""}
                  `}
                >
                  <span className={`
                    ${today
                      ? "bg-primary text-primary-foreground w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold"
                      : ""
                    }
                  `}>
                    {format(day, "d")}
                  </span>
                  {dayEvents.length > 0 && !today && (
                    <div className="absolute bottom-0.5 flex gap-px">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <div key={ev.id} className={`w-1 h-1 rounded-full ${EVENT_COLORS[eventColor(ev.subject)].dot}`} />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Today button */}
        <div className="px-3 py-2">
          <button
            onClick={goToToday}
            className="w-full text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 rounded-md py-1.5 transition-colors"
          >
            Today
          </button>
        </div>

        {/* Upcoming events */}
        <div className="border-t border-border px-3 py-2 flex-1 overflow-y-auto">
          <p className="text-[10px] font-medium text-muted-foreground/50 uppercase tracking-wider mb-2">Upcoming</p>
          <div className="space-y-1">
            {events
              .filter((e) => new Date(e.start.dateTime) >= startOfDay(new Date()))
              .sort((a, b) => new Date(a.start.dateTime).getTime() - new Date(b.start.dateTime).getTime())
              .slice(0, 6)
              .map((ev) => {
                const colorIdx = eventColor(ev.subject);
                return (
                  <button
                    key={ev.id}
                    onClick={() => setSelectedDate(new Date(ev.start.dateTime))}
                    className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-md hover:bg-muted/30 transition-colors"
                  >
                    <div className={`w-0.5 h-6 rounded-full ${EVENT_COLORS[colorIdx].dot} shrink-0`} />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-foreground truncate">{ev.subject}</p>
                      <p className="text-[10px] text-muted-foreground/60">
                        {format(new Date(ev.start.dateTime), "EEE, MMM d")} · {format(new Date(ev.start.dateTime), "h:mm a")}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Refresh */}
        <div className="border-t border-border px-3 py-2">
          <button
            onClick={fetchEvents}
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground/60 hover:text-foreground transition-colors w-full justify-center py-1"
          >
            <RefreshCw className="w-3 h-3" />
            Sync
          </button>
        </div>
      </div>

      {/* Right: Schedule View */}
      <div className="flex-1 flex flex-col bg-card rounded-xl m-2 ml-2 min-w-0">
        {/* Schedule Header */}
        <div className="px-5 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-semibold text-foreground">
              {viewMode === 'day'
                ? format(selectedDate, "EEEE, MMMM d, yyyy")
                : viewMode === 'week'
                ? `${format(weekDays[0], "MMM d")} – ${format(weekDays[6], "MMM d, yyyy")}`
                : format(currentMonth, "MMMM yyyy")
              }
            </h1>
            {isToday(selectedDate) && viewMode === 'day' && (
              <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">Today</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (viewMode === 'month') { setCurrentMonth(m => subMonths(m, 1)); }
                else { setSelectedDate(d => viewMode === 'day' ? addDays(d, -1) : addDays(d, -7)); }
              }}
              className="p-1 hover:bg-muted/50 rounded transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </button>
            <button
              onClick={goToToday}
              className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => {
                if (viewMode === 'month') { setCurrentMonth(m => addMonths(m, 1)); }
                else { setSelectedDate(d => viewMode === 'day' ? addDays(d, 1) : addDays(d, 7)); }
              }}
              className="p-1 hover:bg-muted/50 rounded transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
            <div className="w-px h-4 bg-border/20 mx-2" />
            <button
              onClick={() => setViewMode('day')}
              className={`px-2 py-1 text-[11px] rounded transition-colors ${viewMode === 'day' ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Day
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-2 py-1 text-[11px] rounded transition-colors ${viewMode === 'week' ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Week
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`px-2 py-1 text-[11px] rounded transition-colors ${viewMode === 'month' ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Month
            </button>
            <div className="w-px h-4 bg-border/20 mx-2" />
            <button
              onClick={() => openAddEvent()}
              className="p-1 hover:bg-muted/50 rounded transition-colors"
              title="Add event"
            >
              <Plus className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Schedule Grid */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {loading ? (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Loader2 className="animate-spin mr-2 h-4 w-4" />
              <span className="text-sm">Loading events...</span>
            </div>
          ) : viewMode === 'day' ? (
            /* Day View */
            <div className="relative">
              {scheduleHours.map((hour) => {
                const hourEvents = selectedEvents.filter((ev) => {
                  const evHour = new Date(ev.start.dateTime).getHours();
                  return evHour === hour;
                });

                return (
                  <div key={hour} className="flex border-t border-border min-h-[60px]">
                    {/* Time label */}
                    <div className="w-16 shrink-0 pr-3 pt-1 text-right">
                      <span className="text-[10px] text-muted-foreground/50">
                        {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                      </span>
                    </div>
                    {/* Event area */}
                    <div className="flex-1 py-1 pr-4 space-y-1 cursor-pointer" onClick={() => { if (!hourEvents.length) openAddEvent(selectedDate, hour); }}>
                      {hourEvents.map((event) => {
                        const colorIdx = eventColor(event.subject);
                        const colors = EVENT_COLORS[colorIdx];
                        const startTime = new Date(event.start.dateTime);
                        const endTime = new Date(event.end.dateTime);
                        const durationMins = Math.round((endTime.getTime() - startTime.getTime()) / 60000);

                        return (
                          <div
                            key={event.id}
                            className={`${colors.bg} ${colors.text} ${colors.border} border-l-[3px] rounded-r-lg px-3 py-2 transition-all hover:opacity-90`}
                            style={{ minHeight: Math.max(36, durationMins * 0.8) }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="text-[12px] font-semibold leading-tight truncate">{event.subject}</p>
                                <p className="text-[10px] opacity-70 mt-0.5">
                                  {format(startTime, "h:mm a")} – {format(endTime, "h:mm a")}
                                  {event.location?.displayName && ` · ${event.location.displayName}`}
                                </p>
                                {event.attendees && event.attendees.length > 0 && (
                                  <div className="flex items-center gap-1 mt-1.5">
                                    <Users className="w-2.5 h-2.5 opacity-50" />
                                    <div className="flex -space-x-1">
                                      {event.attendees.slice(0, 3).map((att, i) => (
                                        <div
                                          key={i}
                                          className="w-4 h-4 rounded-full bg-background/50 border border-background/60 flex items-center justify-center text-[6px] font-bold uppercase"
                                          title={att.emailAddress.name}
                                        >
                                          {att.emailAddress.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                                        </div>
                                      ))}
                                      {event.attendees.length > 3 && (
                                        <span className="text-[8px] opacity-50 ml-1">+{event.attendees.length - 3}</span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                              {event.isOnlineMeeting && event.onlineMeeting?.joinUrl && (
                                <a
                                  href={event.onlineMeeting.joinUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity shrink-0"
                                >
                                  <Video className="w-3 h-3" />
                                  Join
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'week' ? (
            /* Week View */
            <div>
              {/* Week day headers */}
              <div className="flex border-b border-border sticky top-0 bg-card z-10">
                <div className="w-16 shrink-0" />
                {weekDays.map((day) => (
                  <div
                    key={day.toISOString()}
                    className={`flex-1 text-center py-2 cursor-pointer transition-colors ${
                      isSameDay(day, selectedDate) ? 'bg-primary/5' : ''
                    }`}
                    onClick={() => { setSelectedDate(day); setViewMode('day'); }}
                  >
                    <div className="text-[10px] text-muted-foreground/50 uppercase">
                      {format(day, "EEE")}
                    </div>
                    <div className={`
                      text-sm font-medium mt-0.5
                      ${isToday(day)
                        ? "bg-primary text-primary-foreground w-7 h-7 rounded-full flex items-center justify-center mx-auto"
                        : "text-foreground"
                      }
                    `}>
                      {format(day, "d")}
                    </div>
                  </div>
                ))}
              </div>

              {/* Week time grid */}
              {scheduleHours.map((hour) => (
                <div key={hour} className="flex border-t border-border min-h-[48px]">
                  <div className="w-16 shrink-0 pr-3 pt-1 text-right">
                    <span className="text-[10px] text-muted-foreground/50">
                      {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                    </span>
                  </div>
                  {weekDays.map((day) => {
                    const dayHourEvents = events.filter((ev) => {
                      const evDate = new Date(ev.start.dateTime);
                      return isSameDay(evDate, day) && evDate.getHours() === hour;
                    });

                    return (
                      <div
                        key={day.toISOString()}
                        onClick={() => { if (!dayHourEvents.length) openAddEvent(day, hour); }}
                        className={`flex-1 border-l border-border px-0.5 py-0.5 cursor-pointer ${
                          isSameDay(day, selectedDate) ? 'bg-primary/[0.02]' : ''
                        }`}
                      >
                        {dayHourEvents.map((event) => {
                          const colors = EVENT_COLORS[eventColor(event.subject)];
                          return (
                            <div
                              key={event.id}
                              className={`${colors.bg} ${colors.text} ${colors.border} border-l-2 rounded-r px-1.5 py-1 text-[9px] leading-tight cursor-pointer hover:opacity-90 transition-opacity`}
                              onClick={() => { setSelectedDate(day); setViewMode('day'); }}
                            >
                              <p className="font-semibold truncate">{event.subject}</p>
                              <p className="opacity-60">{format(new Date(event.start.dateTime), "h:mm a")}</p>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            /* Month View */
            <div className="flex flex-col h-full">
              <div className="grid grid-cols-7 border-b border-border">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="text-center py-2 text-[10px] font-medium text-muted-foreground/50 uppercase tracking-wider">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 flex-1 auto-rows-fr">
                {calendarDays.map((day) => {
                  const dayEvents = eventsForDay(day);
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isSelected = isSameDay(day, selectedDate);
                  const today = isToday(day);

                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => { setSelectedDate(day); setViewMode('day'); }}
                      className={`border-r border-b border-border p-1.5 cursor-pointer transition-colors min-h-[80px]
                        ${isCurrentMonth ? '' : 'opacity-30'}
                        ${isSelected ? 'bg-primary/5' : 'hover:bg-muted/30'}
                      `}
                    >
                      <div className={`text-[11px] font-medium mb-1 ${
                        today
                          ? "bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center"
                          : "text-foreground"
                      }`}>
                        {format(day, "d")}
                      </div>
                      <div className="space-y-0.5">
                        {dayEvents.slice(0, 3).map((ev) => {
                          const colors = EVENT_COLORS[eventColor(ev.subject)];
                          return (
                            <div key={ev.id} className={`${colors.bg} ${colors.text} ${colors.border} border-l-2 rounded-r px-1.5 py-0.5 text-[9px] leading-tight truncate`}>
                              {ev.subject}
                            </div>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <p className="text-[9px] text-muted-foreground/60 pl-1">+{dayEvents.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Event Dialog */}
      <Dialog open={showAddEvent} onOpenChange={setShowAddEvent}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">New Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Title *</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Event title"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                autoFocus
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Date *</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Start Time *</label>
                <input
                  type="time"
                  value={newStartTime}
                  onChange={(e) => setNewStartTime(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">End Time *</label>
                <input
                  type="time"
                  value={newEndTime}
                  onChange={(e) => setNewEndTime(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Location</label>
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="Room or address"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newIsOnline}
                onChange={(e) => setNewIsOnline(e.target.checked)}
                className="rounded border-border"
              />
              <span className="text-sm text-foreground">Online meeting</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <button className="px-4 py-2 text-sm rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors">
                Cancel
              </button>
            </DialogClose>
            <button
              onClick={handleAddEvent}
              disabled={!newTitle.trim() || !newDate}
              className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              Add Event
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

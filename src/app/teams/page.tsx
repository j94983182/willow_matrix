"use client";

import React from "react";
import { MessageSquare, Calendar, Phone, Activity, ArrowRight, Users } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

export default function TeamsPage() {
  const cards = [
    {
      title: "Chat",
      href: "/teams/chat",
      icon: MessageSquare,
      description: "View and send Teams chat messages",
      color: "bg-blue-500/10 text-blue-500",
    },
    {
      title: "Calendar",
      href: "/teams/calendar",
      icon: Calendar,
      description: "View your calendar events and meetings",
      color: "bg-emerald-500/10 text-emerald-500",
    },
    {
      title: "Activity",
      href: "/teams/activity",
      icon: Activity,
      description: "Recent chats and calendar updates",
      color: "bg-amber-500/10 text-amber-500",
    },
    {
      title: "Calls",
      href: "/teams/calls",
      icon: Phone,
      description: "Online meetings and call history",
      color: "bg-violet-500/10 text-violet-500",
    },
  ];

  return (
    <div className="flex-1 p-6 bg-background overflow-y-auto">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Users className="w-5 h-5 text-muted-foreground" />
          <h1 className="text-lg font-semibold text-foreground">Microsoft Teams</h1>
        </div>
        <p className="text-sm text-muted-foreground mb-6 ml-8">
          {format(new Date(), "EEEE, MMMM d")}
        </p>

        <div className="grid grid-cols-2 gap-3">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group flex items-center gap-4 p-4 rounded-xl border border-border/50 bg-card/50 hover:bg-muted/30 transition-colors"
            >
              <div className={`h-10 w-10 rounded-lg ${card.color} flex items-center justify-center shrink-0`}>
                <card.icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{card.title}</p>
                <p className="text-xs text-muted-foreground">{card.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

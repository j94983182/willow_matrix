
"use client";

import React, { useState, useEffect } from "react";
import {
  Lightbulb,
  ArrowUp,
  CheckCircle2,
  Hammer,
  Plus,
  ChevronUp,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubmitIdeaModal } from "@/components/feedback/SubmitIdeaModal";
import { cn } from "@/lib/utils";
import { differenceInBusinessDays, formatDistanceStrict } from "date-fns";

// --- DUMMY DATA FOR UI DEV ---
type FeedbackStatus = "new" | "planned" | "in-production" | "deployed";

interface FeedbackItem {
  id: string;
  title: string;
  description: string;
  votes: number;
  status: FeedbackStatus;
  date: string;
  productionDate?: string;
  deployedDate?: string;
}

const DUMMY_FEEDBACK: FeedbackItem[] = [
  { id: "1", title: "Real-time Options Chain Data", description: "Stream live options pricing directly into the dashboard.", votes: 142, status: "new", date: "2023-10-25" },
  { id: "2", title: "Dark Pool Analytics Integration", description: "Visualize off-exchange trading volume activity.", votes: 98, status: "in-production", date: "2023-11-01", productionDate: "2024-02-15" },
  { id: "3", title: "Mobile App Notifications", description: "Push alerts for price targets and portfolio changes.", votes: 87, status: "planned", date: "2023-11-15" },
  { id: "4", title: "Excel/CSV Export for Reports", description: "Allow downloading client reports in spreadsheet format.", votes: 76, status: "deployed", date: "2023-10-10", productionDate: "2023-11-20", deployedDate: "2023-12-05" },
  { id: "5", title: "Customizable Portfolio Groups", description: "Group clients by strategy or household custom tags.", votes: 65, status: "new", date: "2023-11-20" },
  { id: "6", title: "AI Sentiment Analysis Tool", description: "Analyze news headlines for bullish/bearish sentiment.", votes: 54, status: "in-production", date: "2023-11-05", productionDate: "2024-03-01" },
  { id: "7", title: "Two-Factor Authentication (2FA)", description: "Enhanced security for advisor logins.", votes: 43, status: "deployed", date: "2023-09-01", productionDate: "2023-09-10", deployedDate: "2023-09-18" },
  { id: "8", title: "Integration with Salesforce CRM", description: "Sync contacts directly with Salesforce.", votes: 32, status: "new", date: "2023-11-22" },
  { id: "9", title: "Automated Rebalancing", description: "Automatically rebalance portfolios based on target asset allocation.", votes: 112, status: "new", date: "2023-12-01" },
  { id: "10", title: "Client Portal Document Upload", description: "Allow clients to securely upload documents via the portal.", votes: 89, status: "planned", date: "2023-12-05" },

  { id: "12", title: "Tax-Loss Harvesting Dashboard", description: "Monitor and execute tax-loss harvesting opportunities.", votes: 67, status: "deployed", date: "2023-08-15", productionDate: "2023-09-01", deployedDate: "2023-09-20" },
  { id: "13", title: "Integration with Redtail CRM", description: "Sync contacts and activities with Redtail CRM.", votes: 56, status: "new", date: "2023-12-10" },
  { id: "14", title: "Voice Commands for Assistant", description: "Use voice commands to interact with the Matrix Assistant.", votes: 45, status: "planned", date: "2023-12-12" },
  { id: "15", title: "Enhanced Performance Reporting", description: "More detailed performance metrics and attributions.", votes: 34, status: "deployed", date: "2023-07-20", productionDate: "2023-08-05", deployedDate: "2023-08-25" },
  { id: "16", title: "Crypto Asset Tracking", description: "Track cryptocurrency holdings alongside traditional assets.", votes: 23, status: "new", date: "2023-12-15" },
];

// --- HELPER FUNCTION ---
function calculateDuration(start?: string, end?: string): string {
  if (!start || !end) return "N/A";
  try {
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return "N/A";
    // Using business days for a more realistic "work time" metric
    const days = differenceInBusinessDays(endDate, startDate);
    if (days < 0) return "N/A";
    if (days === 0) return "Less than a day";
    if (days === 1) return "1 business day";
    return `${days} business days`;
  } catch {
    return "N/A";
  }
}


export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [sortBy, setSortBy] = useState("newest");
  const [topVoted, setTopVoted] = useState<FeedbackItem[]>([]);
  const [inProduction, setInProduction] = useState<FeedbackItem[]>([]);
  const [deployed, setDeployed] = useState<FeedbackItem[]>([]);
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());

  const sortAndCategorize = (list: FeedbackItem[], currentSortBy: string) => {
    // Filter the list for "All Suggestions" to only include open items
    let openSuggestions = list.filter(item => item.status === 'new' || item.status === 'planned');

    if (currentSortBy === "newest") {
      openSuggestions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else if (currentSortBy === "votes") {
      openSuggestions.sort((a, b) => b.votes - a.votes);
    }
    setFeedbackList(openSuggestions);

    // Update highlight categories based on the full, original list to keep them consistent
    setTopVoted([...list].filter(f => f.status === 'new' || f.status === 'planned').sort((a, b) => b.votes - a.votes).slice(0, 2));
    setInProduction(list.filter(f => f.status === "in-production"));
    setDeployed(list.filter(f => f.status === "deployed").sort((a, b) => new Date(b.deployedDate!).getTime() - new Date(a.deployedDate!).getTime()));
  };

  useEffect(() => {
    // Initial sort and categorize
    sortAndCategorize(DUMMY_FEEDBACK, "newest");
  }, []);

  const handleVote = (id: string) => {
    const isVoted = votedIds.has(id);
    const updatedDummyData = DUMMY_FEEDBACK.map(item => {
      if (item.id === id) {
        return { ...item, votes: isVoted ? item.votes - 1 : item.votes + 1 };
      }
      return item;
    });

    // This is not ideal in a real app, but for the demo we mutate the "source of truth"
    DUMMY_FEEDBACK.splice(0, DUMMY_FEEDBACK.length, ...updatedDummyData);

    setVotedIds(prev => {
      const newVotedIds = new Set(prev);
      if (isVoted) {
        newVotedIds.delete(id);
      } else {
        newVotedIds.add(id);
      }
      return newVotedIds;
    });

    // Now re-sort and categorize based on the updated data and current sort order
    sortAndCategorize(DUMMY_FEEDBACK, sortBy);
  };

  const handleIdeaSubmit = (idea: { title: string; description: string }) => {
    const newItem: FeedbackItem = {
      id: String(Date.now()),
      title: idea.title,
      description: idea.description,
      votes: 1, // Start with 1 vote from the submitter
      status: 'new',
      date: new Date().toISOString().split('T')[0],
    };
    // Add new item to the DUMMY_FEEDBACK to make it part of the source of truth
    DUMMY_FEEDBACK.unshift(newItem);

    // Create a new Set for voted IDs and add the new item's ID
    const newVotedIds = new Set(votedIds);
    newVotedIds.add(newItem.id);
    setVotedIds(newVotedIds);

    // Re-sort and categorize with the new item
    sortAndCategorize(DUMMY_FEEDBACK, sortBy);
  };


  return (
    <div className="flex h-full flex-col space-y-8 p-8">

      {/* --- Header --- */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            Feedback & Roadmap
          </h1>
        </div>
        <SubmitIdeaModal onIdeaSubmit={handleIdeaSubmit}>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
            <Plus className="mr-2 h-4 w-4" />
            Submit Idea
          </Button>
        </SubmitIdeaModal>
      </div>

      {/* --- Top Section: Highlights Columns --- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Column 1: Top Voted (Blue theme) */}
        <HighlightColumn
          title="Top Voted"
          icon={<ArrowUp className="h-5 w-5 text-blue-500" />}
          borderColor="border-blue-500/30"
          bgColor="bg-blue-50/50 dark:bg-blue-950/20"
          items={topVoted}
        />

        {/* Column 2: In Production (Amber theme) */}
        <HighlightColumn
          title="In Production"
          icon={<Hammer className="h-5 w-5 text-amber-500" />}
          borderColor="border-amber-500/30"
          bgColor="bg-amber-50/50 dark:bg-amber-950/20"
          items={inProduction}
        />

        {/* Column 3: Deployed (Green theme) */}
        <HighlightColumn
          title="Deployed"
          icon={<CheckCircle2 className="h-5 w-5 text-green-500" />}
          borderColor="border-green-500/30"
          bgColor="bg-green-50/50 dark:bg-green-950/20"
          items={deployed.slice(0, 2)}
        />
      </div>

      {/* --- Middle Section: All Requests List --- */}
      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/10 pb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
            All Suggestions ({feedbackList.length})
          </h2>

          <select
            value={sortBy}
            onChange={(e) => {
              const newSortBy = e.target.value;
              setSortBy(newSortBy);
              // When sort changes, re-run the sorting and categorization
              sortAndCategorize(DUMMY_FEEDBACK, newSortBy);
            }}
            className="text-sm rounded-md border-zinc-300 dark:border-zinc-700 bg-transparent text-zinc-700 dark:text-zinc-300 p-1"
          >
            <option value="newest">Newest</option>
            <option value="votes">Most Votes</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {feedbackList.map(item => (
            <FeedbackListItem
              key={item.id}
              item={item}
              onVote={() => handleVote(item.id)}
              hasVoted={votedIds.has(item.id)}
            />
          ))}
        </div>
      </div>

      {/* --- Bottom Section: Deployed History --- */}
      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/10 pb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
            Deployed History
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {deployed.map(item => (
            <DeployedHistoryItem key={item.id} item={item} />
          ))}
        </div>
      </div>

    </div>
  );
}

// --- Internal Components for Layout ---

// 1. The top highlight cards
function HighlightColumn({ title, icon, borderColor, bgColor, items }: { title: string, icon: React.ReactNode, borderColor: string, bgColor: string, items: FeedbackItem[] }) {
  return (
    <div className={`rounded-xl border ${borderColor} ${bgColor} p-4 flex flex-col h-full`}>
      <div className="flex items-center gap-2 mb-4 font-semibold text-zinc-900 dark:text-white">
        {icon}
        <span>{title}</span>
      </div>
      <div className="space-y-3 flex-1">
        {items.length === 0 ? (
          <p className="text-sm text-zinc-500 italic">Nothing here yet.</p>
        ) : items.map(item => (
          <div key={item.id} className="rounded-lg border border-zinc-200 dark:border-white/10 bg-[#f8f8f8] dark:bg-[#0c0c0c] p-3 shadow-sm">
            <h3 className="font-medium text-sm text-zinc-900 dark:text-zinc-100 line-clamp-1">{item.title}</h3>
            <div className="flex items-center justify-between mt-2">
              <StatusBadge status={item.status} />
              <div className="text-xs font-medium flex items-center text-zinc-600 dark:text-zinc-400">
                <ChevronUp className="h-3 w-3 mr-1" /> {item.votes}
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Optional "View All" link for future use */}
      {/* <button className="text-xs text-zinc-500 mt-3 hover:underline text-left">View all...</button> */}
    </div>
  )
}

// 2. The main list items at the bottom
function FeedbackListItem({ item, onVote, hasVoted }: { item: FeedbackItem, onVote: () => void, hasVoted: boolean }) {
  return (
    <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-[#f8f8f8] dark:bg-[#0c0c0c] p-4 flex items-start gap-4 transition-all hover:border-zinc-300 dark:hover:border-white/20">

      {/* Vote Button */}
      <button
        onClick={onVote}
        className={cn(
          "flex flex-col items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 p-2 min-w-[60px] transition-colors group",
          hasVoted
            ? "bg-blue-50 dark:bg-blue-900/50 border-blue-200 dark:border-blue-700"
            : "hover:bg-zinc-100 dark:hover:bg-zinc-700"
        )}
      >
        <ChevronUp className={cn(
          "h-5 w-5 text-zinc-500 dark:text-zinc-400 transition-colors",
          hasVoted ? "text-blue-500" : "group-hover:text-blue-500"
        )} />
        <span className={cn(
          "font-bold text-lg text-zinc-700 dark:text-zinc-300 transition-colors",
          hasVoted ? "text-blue-500" : "group-hover:text-blue-500"
        )}>
          {item.votes}
        </span>
      </button>

      {/* Content */}
      <div className="flex-1">
        <div className="flex items-start justify-between mb-1">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-white">{item.title}</h3>
          <span className="text-xs text-zinc-500 ml-2 whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</span>
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 line-clamp-2">{item.description}</p>
        <StatusBadge status={item.status} />
      </div>
    </div>
  )
}

function DeployedHistoryItem({ item }: { item: FeedbackItem }) {
  const duration = calculateDuration(item.productionDate, item.deployedDate);
  return (
    <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-[#f8f8f8] dark:bg-[#0c0c0c] p-4 flex items-start gap-4 transition-all hover:border-zinc-300 dark:hover:border-white/20">
      <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/50">
        <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-500" />
      </div>
      <div className="flex-1">
        <div className="flex items-start justify-between mb-1">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-white">{item.title}</h3>
          {item.deployedDate &&
            <span className="text-xs text-zinc-500 ml-2 whitespace-nowrap">
              Deployed on {new Date(item.deployedDate).toLocaleDateString()}
            </span>
          }
        </div>
        <div className="flex items-center gap-4 text-sm text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            <span>Total Time: {duration}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ArrowUp className="h-4 w-4" />
            <span>Final Votes: {item.votes}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// 3. Helper utility for status badges
function StatusBadge({ status }: { status: FeedbackStatus }) {
  switch (status) {
    case "new":
    case "planned":
      return <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400">Open</span>;
    case "in-production":
      return <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-500">In Production</span>;
    case "deployed":
      return <span className="inline-flex items-center rounded-full border border-green-200 bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-500">Deployed</span>;
    default:
      return null;
  }
}

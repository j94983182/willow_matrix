"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { Loader2, AlertCircle, Search, RefreshCw, MessageSquare, Users, Phone, UserPlus, Sparkles, PanelRightOpen, Plus } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { getGraphClient, SCOPES } from "@/lib/msal";
import { listChats, getChatMessages, sendChatMessage, getMe } from "@/lib/graph-teams";
import type { Client } from "@microsoft/microsoft-graph-client";
import { RichTextEditor, type RichTextEditorRef } from "@/components/tickets/RichTextEditor";

type ChatMember = {
  displayName: string;
  userId: string;
  email: string;
};

type ChatPreview = {
  id: string;
  topic: string | null;
  chatType: "oneOnOne" | "group" | "meeting";
  lastMessagePreview?: {
    body: { content: string };
    createdDateTime: string;
    from?: { user?: { displayName: string } };
  };
  members: ChatMember[];
};

type ChatMessage = {
  id: string;
  body: { content: string; contentType: string };
  from?: { user?: { id: string; displayName: string } };
  createdDateTime: string;
  messageType: string;
};

function formatTimestamp(dateStr: string) {
  const date = new Date(dateStr);
  if (isToday(date)) return format(date, "h:mm a");
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMM d");
}

function getChatDisplayName(chat: ChatPreview, currentUserId: string): string {
  if (chat.topic) return chat.topic;
  const others = (chat.members || []).filter((m) => m.userId !== currentUserId);
  if (others.length === 0) return "Chat";
  return others.map((m) => m.displayName || "Unknown").join(", ");
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const AVATAR_COLORS = [
  "bg-blue-600", "bg-emerald-600", "bg-amber-600", "bg-rose-600",
  "bg-violet-600", "bg-cyan-600", "bg-pink-600", "bg-teal-600",
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// --- Mock data for UI preview (remove when live Graph API is connected) ---
const MOCK_USER_ID = "me-user-id";

const MOCK_CHATS: ChatPreview[] = [
  {
    id: "chat-1",
    topic: null,
    chatType: "oneOnOne",
    lastMessagePreview: {
      body: { content: "Sounds good, let me pull up the latest report" },
      createdDateTime: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
      from: { user: { displayName: "Sarah Mitchell" } },
    },
    members: [
      { displayName: "Sarah Mitchell", userId: "user-1", email: "sarah.mitchell@company.com" },
      { displayName: "You", userId: MOCK_USER_ID, email: "you@company.com" },
    ],
  },
  {
    id: "chat-2",
    topic: "Project Falcon",
    chatType: "group",
    lastMessagePreview: {
      body: { content: "Updated the deployment schedule for Q2" },
      createdDateTime: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      from: { user: { displayName: "James Park" } },
    },
    members: [
      { displayName: "James Park", userId: "user-2", email: "james.park@company.com" },
      { displayName: "Lisa Chen", userId: "user-3", email: "lisa.chen@company.com" },
      { displayName: "You", userId: MOCK_USER_ID, email: "you@company.com" },
    ],
  },
  {
    id: "chat-3",
    topic: null,
    chatType: "oneOnOne",
    lastMessagePreview: {
      body: { content: "Can you review the PR when you get a chance?" },
      createdDateTime: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      from: { user: { displayName: "Marcus Johnson" } },
    },
    members: [
      { displayName: "Marcus Johnson", userId: "user-4", email: "marcus.johnson@company.com" },
      { displayName: "You", userId: MOCK_USER_ID, email: "you@company.com" },
    ],
  },
  {
    id: "chat-4",
    topic: null,
    chatType: "oneOnOne",
    lastMessagePreview: {
      body: { content: "Meeting moved to 3pm tomorrow" },
      createdDateTime: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      from: { user: { displayName: "Emily Rodriguez" } },
    },
    members: [
      { displayName: "Emily Rodriguez", userId: "user-5", email: "emily.rodriguez@company.com" },
      { displayName: "You", userId: MOCK_USER_ID, email: "you@company.com" },
    ],
  },
  {
    id: "chat-5",
    topic: "Design Review",
    chatType: "group",
    lastMessagePreview: {
      body: { content: "New mockups are uploaded to Figma" },
      createdDateTime: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      from: { user: { displayName: "Aisha Patel" } },
    },
    members: [
      { displayName: "Aisha Patel", userId: "user-6", email: "aisha.patel@company.com" },
      { displayName: "David Kim", userId: "user-7", email: "david.kim@company.com" },
      { displayName: "You", userId: MOCK_USER_ID, email: "you@company.com" },
    ],
  },
  {
    id: "chat-6",
    topic: null,
    chatType: "oneOnOne",
    lastMessagePreview: {
      body: { content: "Thanks for the feedback on the proposal" },
      createdDateTime: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      from: { user: { displayName: "Ryan Cooper" } },
    },
    members: [
      { displayName: "Ryan Cooper", userId: "user-8", email: "ryan.cooper@company.com" },
      { displayName: "You", userId: MOCK_USER_ID, email: "you@company.com" },
    ],
  },
];

const MOCK_MESSAGES: Record<string, ChatMessage[]> = {
  "chat-1": [
    { id: "m01", body: { content: "Hey Sarah, are you available for a quick sync on the Q1 report?", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 120).toISOString(), messageType: "message" },
    { id: "m02", body: { content: "Sure, give me 10 minutes to wrap up what I'm working on", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 118).toISOString(), messageType: "message" },
    { id: "m03", body: { content: "No rush. I wanted to go over the revenue numbers before the leadership meeting", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 115).toISOString(), messageType: "message" },
    { id: "m04", body: { content: "Good call. I noticed a discrepancy in the APAC region data — the totals don't match what finance sent over last week", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 110).toISOString(), messageType: "message" },
    { id: "m05", body: { content: "Which line items are off?", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 108).toISOString(), messageType: "message" },
    { id: "m06", body: { content: "Primarily the services revenue — it's showing $2.3M but finance has $2.1M. I think there's a currency conversion issue", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 105).toISOString(), messageType: "message" },
    { id: "m07", body: { content: "Let me check with David on that. He was handling the FX adjustments", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 100).toISOString(), messageType: "message" },
    { id: "m08", body: { content: "That would be great. Also, I finished the executive summary deck — want me to share it now or wait until the numbers are finalized?", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 95).toISOString(), messageType: "message" },
    { id: "m09", body: { content: "Share it now so I can review the structure. We can update the numbers later", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 90).toISOString(), messageType: "message" },
    { id: "m10", body: { content: "Done — just shared it to the project channel. Let me know if the formatting looks right on the charts", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 85).toISOString(), messageType: "message" },
    { id: "m11", body: { content: "Got it, looking now", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 80).toISOString(), messageType: "message" },
    { id: "m12", body: { content: "The bar chart on slide 4 is hard to read — can you switch it to a stacked view?", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 70).toISOString(), messageType: "message" },
    { id: "m13", body: { content: "Yeah I was thinking the same thing. I'll also add the YoY comparison that Marcus requested", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 65).toISOString(), messageType: "message" },
    { id: "m14", body: { content: "Perfect. What about the customer retention slide?", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 60).toISOString(), messageType: "message" },
    { id: "m15", body: { content: "Still pulling the churn data from the analytics team. They said they'd have it by noon", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 55).toISOString(), messageType: "message" },
    { id: "m16", body: { content: "OK. The meeting is at 3 so we have some buffer. Did you loop in Emily on the marketing spend section?", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 50).toISOString(), messageType: "message" },
    { id: "m17", body: { content: "Yes, she sent me her slides yesterday. I incorporated them into the main deck already", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 45).toISOString(), messageType: "message" },
    { id: "m18", body: { content: "Great work. One more thing — can you add a slide on the new product pipeline? James had some updates from the roadmap review", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 35).toISOString(), messageType: "message" },
    { id: "m19", body: { content: "Will do. I'll reach out to James for the latest timeline and feature list", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 30).toISOString(), messageType: "message" },
    { id: "m20", body: { content: "Sounds good. Let's plan to do a final review at 1:30 before the meeting", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 25).toISOString(), messageType: "message" },
    { id: "m21", body: { content: "Works for me. I'll have everything updated by then", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 20).toISOString(), messageType: "message" },
    { id: "m22", body: { content: "Hey quick update — David confirmed the FX issue. The correct APAC number is $2.15M", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 15).toISOString(), messageType: "message" },
    { id: "m23", body: { content: "Got it, updating now. Also the analytics team just sent the churn data — retention is at 94.2% which is up from last quarter", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 12).toISOString(), messageType: "message" },
    { id: "m24", body: { content: "That's a strong number. Make sure to highlight that in the summary", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 10).toISOString(), messageType: "message" },
    { id: "m25", body: { content: "Already on it. I'll send the final version in about 20 minutes", contentType: "text" }, from: { user: { id: "user-1", displayName: "Sarah Mitchell" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 8).toISOString(), messageType: "message" },
  ],
  "chat-2": [
    { id: "m5", body: { content: "Team, we need to finalize the timeline", contentType: "text" }, from: { user: { id: MOCK_USER_ID, displayName: "You" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 60).toISOString(), messageType: "message" },
    { id: "m6", body: { content: "I can have the backend estimates by EOD", contentType: "text" }, from: { user: { id: "user-3", displayName: "Lisa Chen" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 55).toISOString(), messageType: "message" },
    { id: "m7", body: { content: "Updated the deployment schedule for Q2", contentType: "text" }, from: { user: { id: "user-2", displayName: "James Park" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 45).toISOString(), messageType: "message" },
  ],
  "chat-3": [
    { id: "m8", body: { content: "Can you review the PR when you get a chance?", contentType: "text" }, from: { user: { id: "user-4", displayName: "Marcus Johnson" } }, createdDateTime: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), messageType: "message" },
  ],
};
// --- End mock data ---

export default function TeamsChat() {
  const [graphClient, setGraphClient] = useState<Client | null>(null);
  const [currentUserId, setCurrentUserId] = useState(MOCK_USER_ID);
  const [chats, setChats] = useState<ChatPreview[]>(MOCK_CHATS);
  const [selectedChat, setSelectedChat] = useState<ChatPreview | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const richTextEditorRef = useRef<RichTextEditorRef>(null);
  const recognitionRef = useRef<any>(null);
  const baseMessageRef = useRef("");
  const imageInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }
        if (final) {
          const updated = baseMessageRef.current + final;
          baseMessageRef.current = updated;
          setNewMessage(updated);
          if (richTextEditorRef.current) {
            richTextEditorRef.current.clear();
          }
          setTimeout(() => setNewMessage(updated), 0);
        }
        if (interim) {
          setInterimText(interim);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        setInterimText("");
      };

      recognition.onend = () => {
        setIsRecording(false);
        setInterimText("");
        baseMessageRef.current = "";
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      baseMessageRef.current = newMessage;
      setInterimText("");
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Failed to start recognition:", err);
        recognitionRef.current.stop();
      }
    }
  };

  const initialize = async () => {
    setLoading(true);
    setError(null);
    try {
      const client = await getGraphClient(SCOPES.teams);
      setGraphClient(client);

      const [chatsResponse, meResponse] = await Promise.all([
        listChats(client),
        getMe(client),
      ]);

      setCurrentUserId(meResponse.id);
      setChats(chatsResponse.value || []);
      setConnected(true);
    } catch (err: any) {
      console.error(err);
      // Fall back to mock data silently
      setConnected(true);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (chat: ChatPreview) => {
    setSelectedChat(chat);
    // Use mock messages if no graph client
    if (!graphClient) {
      setMessages(MOCK_MESSAGES[chat.id] || []);
      return;
    }
    setMessagesLoading(true);
    try {
      const response = await getChatMessages(graphClient, chat.id);
      const userMessages = (response.value || []).filter(
        (m: ChatMessage) => m.messageType === "message"
      );
      setMessages(userMessages);
    } catch (err: any) {
      console.error("Failed to load messages:", err);
      setMessages(MOCK_MESSAGES[chat.id] || []);
    } finally {
      setMessagesLoading(false);
    }
  };

  const handleSend = async () => {
    const content = newMessage.trim();
    if (!selectedChat || !content || content === '<p></p>') return;
    setSending(true);
    try {
      // Strip HTML for Graph API send (it expects plain text or HTML)
      if (graphClient) {
        await sendChatMessage(graphClient, selectedChat.id, content);
      }
      // Add to local messages for mock mode
      const newMsg: ChatMessage = {
        id: `local-${Date.now()}`,
        body: { content, contentType: "html" },
        from: { user: { id: currentUserId, displayName: "You" } },
        createdDateTime: new Date().toISOString(),
        messageType: "message",
      };
      setMessages((prev) => [...prev, newMsg]);
      setNewMessage("");
      richTextEditorRef.current?.clear();
      richTextEditorRef.current?.focus();
    } catch (err: any) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };


  const filteredChats = chats.filter((chat) => {
    if (!searchQuery) return true;
    const name = getChatDisplayName(chat, currentUserId).toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <Loader2 className="animate-spin mr-2 h-5 w-5" />
        Connecting to Teams...
      </div>
    );
  }

  return (
    <div className="flex w-full bg-background overflow-hidden -mx-6 -mb-6" style={{ height: "calc(100vh - var(--hh, 48px) - 1.5rem)" }}>
      {/* Chat Sidebar */}
      <div className="w-[350px] flex flex-col bg-card rounded-xl m-2 mr-0 shadow-sm">
        {/* Chat Header */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-base font-semibold text-foreground">Chat</h1>
            <button onClick={() => initialize()} className="p-1.5 hover:bg-muted rounded-md transition-colors" title="Refresh">
              <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              placeholder="Search people and chats"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-muted/40 rounded-md outline-none focus:ring-1 focus:ring-primary/50 placeholder:text-muted-foreground/60"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm">
              <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
              <p>No chats found</p>
            </div>
          ) : (
            <>
              {/* Recent Section */}
              <div className="px-4 pt-4 pb-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Recent</p>
              </div>
              {filteredChats.filter(c => c.lastMessagePreview).map((chat) => {
                const displayName = getChatDisplayName(chat, currentUserId);
                const isGroup = chat.chatType === "group" || chat.chatType === "meeting";
                const lastMessage = chat.lastMessagePreview;

                return (
                  <div
                    key={chat.id}
                    onClick={() => loadMessages(chat)}
                    className={`
                      mx-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors flex items-center gap-3
                      ${selectedChat?.id === chat.id
                        ? "bg-accent/60"
                        : "hover:bg-muted/40"
                      }
                    `}
                  >
                    <div className={`h-9 w-9 rounded-full ${avatarColor(displayName)} flex items-center justify-center text-white text-xs font-semibold shrink-0`}>
                      {isGroup ? <Users className="w-4 h-4" /> : getInitials(displayName)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <span className="truncate text-sm font-medium text-foreground">{displayName}</span>
                        {lastMessage?.createdDateTime && (
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                            {formatTimestamp(lastMessage.createdDateTime)}
                          </span>
                        )}
                      </div>
                      {lastMessage?.body?.content && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {lastMessage.from?.user?.displayName && (
                            <span className="font-medium">{lastMessage.from.user.displayName}: </span>
                          )}
                          {lastMessage.body.content.replace(/<[^>]*>/g, "")}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Contacts Section */}
              {(() => {
                const contactNames = new Map<string, ChatMember>();
                filteredChats.forEach(chat => {
                  (chat.members || [])
                    .filter(m => m.userId !== currentUserId && m.displayName)
                    .forEach(m => { if (!contactNames.has(m.userId)) contactNames.set(m.userId, m); });
                });
                const contacts = Array.from(contactNames.values()).sort((a, b) =>
                  a.displayName.localeCompare(b.displayName)
                );
                if (contacts.length === 0) return null;
                return (
                  <>
                    <div className="px-4 pt-5 pb-1.5">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Contacts</p>
                    </div>
                    {contacts.map((contact) => {
                      const contactChat = filteredChats.find(
                        c => c.chatType === "oneOnOne" && c.members?.some(m => m.userId === contact.userId)
                      );
                      return (
                        <div
                          key={contact.userId}
                          onClick={() => contactChat && loadMessages(contactChat)}
                          className={`mx-2 px-3 py-2 rounded-lg flex items-center gap-3 transition-colors ${
                            contactChat ? "cursor-pointer hover:bg-muted/40" : "opacity-60"
                          }`}
                        >
                          <div className={`h-8 w-8 rounded-full ${avatarColor(contact.displayName)} flex items-center justify-center text-white text-[10px] font-semibold shrink-0`}>
                            {getInitials(contact.displayName)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm text-foreground truncate block">{contact.displayName}</span>
                            {contact.email && (
                              <span className="text-[11px] text-muted-foreground truncate block">{contact.email}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </>
          )}
        </div>
      </div>

      {/* Message Thread */}
      <div className="flex-1 flex flex-col bg-card rounded-xl m-2 ml-2 shadow-sm min-w-0">
        {selectedChat ? (
          <>
            {/* Top bar: avatar + name + action icons */}
            <div className="px-5 py-3 flex items-center gap-3">
              <div className={`h-8 w-8 rounded-full ${avatarColor(getChatDisplayName(selectedChat, currentUserId))} flex items-center justify-center text-white text-xs font-semibold shrink-0`}>
                {selectedChat.chatType === "group" || selectedChat.chatType === "meeting"
                  ? <Users className="w-3.5 h-3.5" />
                  : getInitials(getChatDisplayName(selectedChat, currentUserId))}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-foreground truncate">
                  {getChatDisplayName(selectedChat, currentUserId)}
                </h2>
                {selectedChat.chatType !== "oneOnOne" && (
                  <p className="text-[11px] text-muted-foreground">
                    {(selectedChat.members || []).length} members
                  </p>
                )}
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-0.5 ml-4">
                {["Chat", "Shared", "Storyline"].map((tab, i) => (
                  <button
                    key={tab}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      i === 0
                        ? "bg-accent/60 text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
                <button className="px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-md transition-colors flex items-center gap-1">
                  <Plus className="w-3 h-3" />
                  <span>Add a tab</span>
                </button>
              </div>

              {/* Right action icons */}
              <div className="flex items-center gap-0.5 ml-auto shrink-0">
                <button className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-md transition-colors" title="Call">
                  <Phone className="w-4 h-4" />
                </button>
                <button className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-md transition-colors" title="Add people">
                  <UserPlus className="w-4 h-4" />
                </button>
                <button className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-md transition-colors" title="Copilot">
                  <Sparkles className="w-4 h-4" />
                </button>
                <button className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-md transition-colors" title="Search">
                  <Search className="w-4 h-4" />
                </button>
                <button className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-md transition-colors" title="Open chat details">
                  <PanelRightOpen className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col mx-3 mb-3 gap-7 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-5 py-4 rounded-xl bg-background">
                {messagesLoading ? (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Loader2 className="animate-spin mr-2 h-4 w-4" />
                    <span className="text-sm">Loading messages...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
                    <MessageSquare className="w-10 h-10 mb-3 opacity-30" />
                    <p className="text-sm">No messages yet</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {messages.map((msg, i) => {
                      const isMe = msg.from?.user?.id === currentUserId;
                      const senderName = msg.from?.user?.displayName || "Unknown";
                      const showSender =
                        !isMe && (i === 0 || messages[i - 1]?.from?.user?.id !== msg.from?.user?.id);
                      const showTimestamp =
                        i === 0 ||
                        new Date(msg.createdDateTime).getTime() -
                          new Date(messages[i - 1].createdDateTime).getTime() > 300000;

                      return (
                        <div key={msg.id}>
                          {showTimestamp && (
                            <div className="flex items-center justify-center my-4">
                              <span className="text-[10px] text-muted-foreground bg-muted/50 px-2.5 py-0.5 rounded-full">
                                {format(new Date(msg.createdDateTime), "MMM d, h:mm a")}
                              </span>
                            </div>
                          )}
                          <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[70%] ${isMe ? "items-end" : "items-start"}`}>
                              {showSender && (
                                <p className="text-[11px] text-muted-foreground font-medium mb-0.5 px-1">
                                  {senderName}
                                </p>
                              )}
                              <div
                                className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed ${
                                  isMe
                                    ? "bg-blue-600 text-white rounded-br-md"
                                    : "bg-muted/70 text-foreground rounded-bl-md"
                                }`}
                                dangerouslySetInnerHTML={{ __html: msg.body?.content || "" }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <div className="shrink-0">
                <RichTextEditor
                  ref={richTextEditorRef}
                  value={newMessage}
                  onChange={setNewMessage}
                  placeholder="Type a message..."
                  disabled={sending}
                  onSend={handleSend}
                  onToggleRecording={toggleRecording}
                  onImage={() => imageInputRef.current?.click()}
                  isRecording={isRecording}
                  canSend={!isRecording && !sending && newMessage.trim().length > 0 && newMessage !== '<p></p>'}
                  interimText={interimText}
                />
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      console.log("Image selected:", file.name);
                    }
                    e.target.value = "";
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
            <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 opacity-50" />
            </div>
            <p className="text-sm">Select a conversation</p>
          </div>
        )}
      </div>
    </div>
  );
}

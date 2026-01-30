"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { Loader2, AlertCircle, Search, RefreshCw, Send, MessageSquare, Users } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { getGraphClient, SCOPES } from "@/lib/msal";
import { listChats, getChatMessages, sendChatMessage, getMe } from "@/lib/graph-teams";
import type { Client } from "@microsoft/microsoft-graph-client";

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

export default function TeamsChat() {
  const [graphClient, setGraphClient] = useState<Client | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatPreview | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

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
      if (err.errorCode === "interaction_in_progress") {
        setError("Login popup is open in another window. Close it or refresh.");
      } else if (err.message?.includes("unauthorized_client")) {
        setError("Ensure your Azure App is set to 'Multitenant + Personal' and has Chat.Read permissions.");
      } else {
        setError(err.message || "Failed to connect to Microsoft Teams.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Don't auto-connect — let user click "Connect" to trigger MSAL login

  const loadMessages = async (chat: ChatPreview) => {
    if (!graphClient) return;
    setSelectedChat(chat);
    setMessagesLoading(true);
    try {
      const response = await getChatMessages(graphClient, chat.id);
      const userMessages = (response.value || []).filter(
        (m: ChatMessage) => m.messageType === "message"
      );
      setMessages(userMessages);
    } catch (err: any) {
      console.error("Failed to load messages:", err);
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  };

  const handleSend = async () => {
    if (!graphClient || !selectedChat || !newMessage.trim()) return;
    setSending(true);
    try {
      await sendChatMessage(graphClient, selectedChat.id, newMessage.trim());
      setNewMessage("");
      await loadMessages(selectedChat);
      inputRef.current?.focus();
    } catch (err: any) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const filteredChats = chats.filter((chat) => {
    if (!searchQuery) return true;
    const name = getChatDisplayName(chat, currentUserId).toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  if (!connected && !loading && !error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-2">
          <MessageSquare className="w-8 h-8 text-muted-foreground opacity-50" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Microsoft Teams Chat</h2>
        <p className="text-sm text-muted-foreground text-center max-w-sm">
          Connect your Microsoft 365 account to view and send Teams chat messages.
        </p>
        <button
          onClick={initialize}
          className="px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Connect to Teams
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <Loader2 className="animate-spin mr-2 h-5 w-5" />
        Connecting to Teams...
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
        <button
          onClick={initialize}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full bg-background divide-x divide-border overflow-hidden">
      {/* Chat List */}
      <div className="w-[350px] flex flex-col bg-card/50">
        <div className="p-3 border-b flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Search chats"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted/50 rounded-md outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <button onClick={() => initialize()} className="p-2 hover:bg-muted rounded" title="Refresh">
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm">
              <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
              <p>No chats found</p>
            </div>
          ) : (
            filteredChats.map((chat) => {
              const displayName = getChatDisplayName(chat, currentUserId);
              const isGroup = chat.chatType === "group" || chat.chatType === "meeting";
              const lastMessage = chat.lastMessagePreview;

              return (
                <div
                  key={chat.id}
                  onClick={() => loadMessages(chat)}
                  className={`
                    p-3.5 border-b cursor-pointer transition-colors flex items-start gap-3
                    ${selectedChat?.id === chat.id
                      ? "bg-accent/50 border-l-4 border-l-primary"
                      : "hover:bg-muted/30 border-l-4 border-l-transparent"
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
            })
          )}
        </div>
      </div>

      {/* Message Thread */}
      <div className="flex-1 flex flex-col bg-background min-w-0">
        {selectedChat ? (
          <>
            <div className="px-5 py-3.5 border-b flex items-center gap-3">
              <div className={`h-8 w-8 rounded-full ${avatarColor(getChatDisplayName(selectedChat, currentUserId))} flex items-center justify-center text-white text-xs font-semibold`}>
                {selectedChat.chatType === "group" || selectedChat.chatType === "meeting"
                  ? <Users className="w-3.5 h-3.5" />
                  : getInitials(getChatDisplayName(selectedChat, currentUserId))}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {getChatDisplayName(selectedChat, currentUserId)}
                </h2>
                {selectedChat.chatType !== "oneOnOne" && (
                  <p className="text-[11px] text-muted-foreground">
                    {(selectedChat.members || []).length} members
                  </p>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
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
                                  ? "bg-primary text-primary-foreground rounded-br-md"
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

            <div className="px-4 py-3 border-t bg-card/30">
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  disabled={sending}
                  className="flex-1 px-4 py-2.5 text-sm bg-muted/50 rounded-lg outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground disabled:opacity-50"
                />
                <button
                  onClick={handleSend}
                  disabled={!newMessage.trim() || sending}
                  className="p-2.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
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

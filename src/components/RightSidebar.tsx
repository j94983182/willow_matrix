import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { usePathname } from "next/navigation";

interface RightSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function RightSidebar({ isOpen, onToggle }: RightSidebarProps) {
  const [text, setText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const pathname = usePathname();
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom whenever messages or processing state changes
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [messages, isProcessing]);

  // Focus input when sidebar opens or after sending a message
  useEffect(() => {
    if (isOpen && !isProcessing) {
      inputRef.current?.focus();
    }
  }, [isOpen, isProcessing]);

  // Reset messages when changing pages - complete isolation per page
  useEffect(() => {
    setMessages([]);
  }, [pathname]);

  const handleSend = async () => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date()
    };

    const userQuery = text.trim();
    setMessages(prev => [...prev, userMessage]);
    setText("");
    setIsProcessing(true);

    try {
      const response = await fetch('/api/maven-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userQuery,
          pathname: pathname,
          conversationHistory: [...messages, userMessage]
        })
      });

      const data = await response.json();

      // Handle both successful and error responses
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || "I'm here to help with this page.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Trigger a refresh event for any page components listening
      window.dispatchEvent(new CustomEvent('maven-db-updated'));

      // Trigger export if requested by Maven
      if (data.triggerExport) {
        window.dispatchEvent(new CustomEvent('maven-export-requested'));
      }

    } catch (error) {
      console.error('Maven chat error:', error);

      // Fallback response on complete failure
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } finally {
      setIsProcessing(false);
      // Ensure input is focused after processing
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={`
        fixed right-0 top-0 bottom-0 z-30 w-96 
        bg-white/95 dark:bg-black/90 backdrop-blur-xl shadow-2xl
        border-l border-border/20 dark:border-white/5
        transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "translate-x-full"}
      `}
    >
      {/* Toggle handle */}
      <div
        onClick={onToggle}
        className="
          absolute -left-8 top-1/2 -translate-y-1/2 flex h-16 w-8 cursor-pointer items-center justify-center 
          rounded-l-md shadow-sm transition-colors 
          border-y border-l border-border/20 dark:border-white/5
          bg-white/80 dark:bg-black/90 hover:bg-white dark:hover:bg-black
          backdrop-blur-sm
        "
      >
        {isOpen ? (
          <ChevronRight className="h-5 w-5 text-muted-foreground opacity-50" />
        ) : (
          <ChevronLeft className="h-5 w-5 text-muted-foreground opacity-50" />
        )}
      </div>

      {/* Sidebar Content */}
      <div className="flex h-full flex-col pt-16">
        {/* Header */}
        <div className="px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="text-lg font-medium">✨ Maven</span>
          </div>
        </div>

        {/* Messages Area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4">
                <span className="text-2xl">✨</span>
              </div>
              <span className="text-lg font-medium text-foreground mb-2">Maven</span>
              <span className="text-sm text-muted-foreground">Ask me anything about this page</span>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-muted/50 text-foreground'
                    }`}
                >
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </p>
                </div>
              </div>
            ))
          )}

          {isProcessing && (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-muted/50">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-border/20 dark:border-white/5 bg-background/20 p-4">
          <div className="relative">
            <Textarea
              ref={inputRef}
              placeholder="Ask Maven anything..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isProcessing}
              className="min-h-[80px] w-full resize-none rounded-xl border-border/30 dark:border-white/10 bg-background/50 pr-12 text-sm focus:bg-background focus:ring-1 focus:ring-blue-500/50"
            />
            <Button
              size="icon"
              onClick={handleSend}
              disabled={!text.trim() || isProcessing}
              className="absolute bottom-2 right-2 h-8 w-8 rounded-lg bg-blue-600 hover:bg-blue-500"
            >
              <Send className="h-4 w-4 text-white" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

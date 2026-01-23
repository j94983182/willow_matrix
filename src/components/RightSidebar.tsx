import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Send, Loader2, Paperclip, X, FileIcon, ImageIcon, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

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

// Map pathnames to suggested prompts
const PAGE_PROMPTS: Record<string, string[]> = {
  '/crm/home-office': [
    "Which firms use Schwab as a custodian?",
    "Show me firms with more than 5 staff members.",
    "Export all partner firms to Excel.",
    "Who are the top Pershing firms?"
  ],
  // Fallback prompts
  'default': [
    "What can you do on this page?",
    "How do I use this dashboard?",
    "Show me a summary of my tasks."
  ]
};

export function RightSidebar({ isOpen, onToggle }: RightSidebarProps) {
  const [text, setText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const pathname = usePathname();
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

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
    if (!text.trim() && selectedFiles.length === 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim() + (selectedFiles.length > 0 ? `\n\n[Attached: ${selectedFiles.map(f => f.name).join(", ")}]` : ""),
      timestamp: new Date()
    };

    const userQuery = text.trim();
    setMessages(prev => [...prev, userMessage]);
    setText("");
    setSelectedFiles([]);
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

  const handlePromptClick = async (prompt: string) => {
    // Set text so it's visible in the input briefly if needed, but we essentially skip the input step
    setText(prompt);
    // We need to trigger send but handleSend relies on 'text' state which won't be updated yet
    // So we'll pass the prompt directly to a modified send logic or just use a timeout
    setTimeout(() => {
      handleSendWithText(prompt);
    }, 10);
  };

  const handleSendWithText = async (customText: string) => {
    if (!customText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: customText.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setText("");
    setIsProcessing(true);

    try {
      const response = await fetch('/api/maven-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: customText.trim(),
          pathname: pathname,
          conversationHistory: [...messages, userMessage]
        })
      });

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || "I'm here to help with this page.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
      window.dispatchEvent(new CustomEvent('maven-db-updated'));
      if (data.triggerExport) {
        window.dispatchEvent(new CustomEvent('maven-export-requested'));
      }
    } catch (error) {
      console.error('Maven chat error:', error);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    } finally {
      setIsProcessing(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        setText(prev => prev + (prev ? ' ' : '') + finalTranscript);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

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


        {/* Messages Area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-full py-10">
              <div className="text-center mb-8">
                <span className="text-xl font-semibold text-foreground block">Maven Assistant</span>
              </div>

              <div className="w-full space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-bold mb-3 px-2">Suggestions</p>
                {(PAGE_PROMPTS[pathname] || PAGE_PROMPTS['default']).map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handlePromptClick(prompt)}
                    className="w-full text-left p-3 rounded-xl border border-border/20 bg-muted/30 hover:bg-muted/50 hover:border-blue-500/30 transition-all text-sm text-muted-foreground hover:text-foreground group"
                  >
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-500/50 group-hover:bg-blue-500 transition-colors" />
                      {prompt}
                    </span>
                  </button>
                ))}
              </div>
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
          {/* File Previews */}
          {selectedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {selectedFiles.map((file, i) => (
                <div key={i} className="relative group bg-muted/50 rounded-lg p-2 border border-border/20 flex items-center gap-2 max-w-[150px]">
                  {file.type.startsWith('image/') ? (
                    <ImageIcon className="h-4 w-4 text-blue-400 shrink-0" />
                  ) : (
                    <FileIcon className="h-4 w-4 text-amber-400 shrink-0" />
                  )}
                  <span className="text-[10px] truncate pr-4">{file.name}</span>
                  <button
                    onClick={() => removeFile(i)}
                    className="absolute -top-1.5 -right-1.5 bg-background border border-border/20 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="relative">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple
              className="hidden"
            />
            <Textarea
              ref={inputRef}
              placeholder="Ask Maven anything or upload files..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isProcessing}
              className="min-h-[100px] w-full resize-none rounded-xl border-border/30 dark:border-white/10 bg-background/50 pl-4 pr-12 pb-10 text-sm focus:bg-background focus:ring-1 focus:ring-blue-500/50"
            />
            <div className="absolute bottom-2 left-2 flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={handleFileClick}
                disabled={isProcessing}
                className="h-8 w-8 rounded-lg hover:bg-muted"
                title="Upload files"
              >
                <Paperclip className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
            <div className="absolute bottom-2 right-2 flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={toggleListening}
                disabled={isProcessing}
                className={cn(
                  "h-8 w-8 rounded-lg transition-colors",
                  isListening ? "bg-red-500/20 text-red-500 hover:bg-red-500/30" : "hover:bg-muted"
                )}
                title={isListening ? "Stop listening" : "Talk to Maven"}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-muted-foreground" />}
              </Button>
              <Button
                size="icon"
                onClick={handleSend}
                disabled={(!text.trim() && selectedFiles.length === 0) || isProcessing}
                className="h-8 w-8 rounded-lg bg-blue-600 hover:bg-blue-500"
              >
                <Send className="h-4 w-4 text-white" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

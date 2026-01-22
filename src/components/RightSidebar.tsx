import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useReminders } from "@/contexts/reminders-context";
import { processReminder } from "@/app/actions/process-reminder";
import { usePathname } from "next/navigation";
import { toast } from "sonner";

interface RightSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function RightSidebar({ isOpen, onToggle }: RightSidebarProps) {
  const [text, setText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const { addReminder } = useReminders();
  const pathname = usePathname();
  const [displayText, setDisplayText] = useState<{ title: string, subtitle: string } | null>(null);

  // Reset display when changing pages
  useEffect(() => {
    setDisplayText(null);
  }, [pathname]);

  const handleSend = async () => {
    if (!text.trim()) return;

    // Snapshot query for fallback
    const originalText = text;

    setIsProcessing(true);
    setText(""); // Clear input

    try {
      const isCrm = pathname?.includes('/crm');
      const aiResult = await processReminder(originalText, pathname);

      // 1. If AI identified it as a Q&A Response -> Show Answer Only
      if (aiResult.success && aiResult.type === 'response') {
        setDisplayText({
          title: "Maven Response",
          subtitle: aiResult.data.text
        });
        return; // STOP: Do not save to reminders
      }

      // 2. If we are in CRM mode, be strict.
      // If AI failed or didn't explicitly return a 'reminder' type, assume it was a failed question.
      if (isCrm && (!aiResult.success || aiResult.type !== 'reminder')) {
        setDisplayText({
          title: "Maven",
          subtitle: "I couldn't find an answer to that."
        });
        return; // STOP: Do not save "who works at..." as a task
      }

      // 3. Otherwise (Standard Reminder or Explicit Task) -> Save to Reminders
      const finalText = aiResult.data.text || originalText;
      const tags = aiResult.data.tags || [];
      const date = aiResult.data.dueDate ? new Date(aiResult.data.dueDate + 'T12:00:00') : undefined;

      addReminder(finalText, tags, date);
      toast.success("Saved new task");

      setDisplayText({
        title: "Task Saved",
        subtitle: finalText
      });

    } catch (e) {
      console.error(e);
      // Only fallback save to reminders if NOT in CRM
      if (!pathname?.includes('/crm')) {
        addReminder(originalText);
        setDisplayText({
          title: "Task Saved",
          subtitle: originalText
        });
      } else {
        setDisplayText({
          title: "Error",
          subtitle: "Something went wrong processing your request."
        });
      }
    } finally {
      setIsProcessing(false);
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
      {/* ... toggle handle ... */}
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

      {/* --- Sidebar Content --- */}
      <div className="flex h-full flex-col pt-16">

        {/* Header / Main Body */}
        <div className="flex-1 p-6">
          <div className="flex h-full flex-col rounded-xl border-2 border-dashed border-muted-foreground/10 p-5 text-muted-foreground/50 overflow-hidden relative">
            {isProcessing ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Loader2 className="mb-2 h-8 w-8 animate-spin opacity-50" />
                <span className="text-sm">Thinking...</span>
              </div>
            ) : displayText ? (
              <div className="flex flex-col h-full w-full text-left">
                <div className="flex items-center gap-2 mb-3 text-primary font-medium pb-2 border-b border-border/10 w-full">
                  <span>✨ Maven</span>
                </div>
                <div className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed overflow-y-auto pr-1 scrollbar-hide">
                  {displayText.subtitle}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <span className="mb-2 text-lg font-medium text-foreground">Maven</span>
                <span className="text-sm text-foreground/80">I can help you capture tasks.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer (Input Area) */}
        <div className="border-t border-border/20 dark:border-white/5 bg-background/20 p-4">
          <div className="relative">
            <Textarea
              placeholder="Type a reminder..."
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

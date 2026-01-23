import { Ticket, Team } from "@/types/ticket";
import { Button } from "@/components/ui/button";
import {
    ArrowRightLeft,
    UserCircle2,
    UserMinus,
    ChevronDown,
    CheckCircle2,
    XCircle,
    Clock,
    User,
    Hash,
    Building2,
    Calendar,
    MessageSquare,
    StickyNote,
    History,
    Paperclip,
    FileText,
    SendHorizontal,
    X,
    Mic,
    Timer,
    TimerOff,
    Sparkles
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useState, useRef, useEffect, useMemo } from "react";
import { TransferTicketModal } from "./TransferTicketModal";
import { CloseTicketModal } from "./CloseTicketModal";
import { formatDistanceToNow, format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/settings-context";

interface TicketDetailPanelProps {
    ticket: Ticket | undefined;
    onTransfer: (ticketId: string, toTeam: Team) => void;
    onAssignToMe?: (ticketId: string) => void;
    onUnassign?: (ticketId: string) => void;
    onAddActivity: (ticketId: string, message: string, type: 'note' | 'reply', attachments?: string[]) => void;
    onCloseTicket?: (ticketId: string, status: 'Completed' | 'Closed', message: string, type: 'note' | 'reply') => void;
    onTimerExpiredChange?: (ticketId: string, expired: boolean) => void;
    onUpdateTicket?: (ticketId: string, updates: Partial<Ticket>) => void;
}

export function TicketDetailPanel({ ticket, onTransfer, onAssignToMe, onUnassign, onAddActivity, onCloseTicket, onTimerExpiredChange, onUpdateTicket }: TicketDetailPanelProps) {
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [transferModalInitialMode, setTransferModalInitialMode] = useState<'team' | 'user' | null>(null);
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [closeStatus, setCloseStatus] = useState<'Completed' | 'Closed'>('Completed');
    const { ticketToTextMode } = useSettings();

    const [replyMode, setReplyMode] = useState<'internal' | 'client' | 'activity'>('client');
    const [message, setMessage] = useState("");
    const [attachments, setAttachments] = useState<File[]>([]);
    const [isRecording, setIsRecording] = useState(false);
    const [previewFile, setPreviewFile] = useState<string | null>(null);
    const [interimText, setInterimText] = useState("");
    const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
    const [pendingTimerSeconds, setPendingTimerSeconds] = useState(300);
    const [isTimerOpen, setIsTimerOpen] = useState(false);
    const [isTimerActive, setIsTimerActive] = useState(false);
    const [isTimerExpired, setIsTimerExpired] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const recognitionRef = useRef<any>(null);
    const baseMessageRef = useRef("");

    // Refs for stable access in interval
    const ticketRef = useRef(ticket);
    const onUpdateTicketRef = useRef(onUpdateTicket);

    useEffect(() => {
        ticketRef.current = ticket;
        onUpdateTicketRef.current = onUpdateTicket;
    }, [ticket, onUpdateTicket]);

    // Auto-resize textarea
    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            const newHeight = Math.min(textarea.scrollHeight, 200);
            textarea.style.height = `${newHeight}px`;
        }
    }, [message, interimText]);

    // Timer Logic
    useEffect(() => {
        if (!ticket?.timerEndsAt) {
            setTimerSeconds(null);
            setIsTimerActive(false);
            if (ticket?.timerExpired) setIsTimerExpired(true);
            else setIsTimerExpired(false);
            return;
        }

        const endsAt = new Date(ticket.timerEndsAt).getTime();
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));

        if (remaining > 0) {
            setTimerSeconds(remaining);
            setIsTimerActive(true);
            setIsTimerExpired(false);
        } else {
            setTimerSeconds(0);
            setIsTimerActive(false);
            setIsTimerExpired(true);
            // If we just expired and the ticket isn't marked as expired yet, update it
            if (!ticket.timerExpired && onUpdateTicket) {
                setTimeout(() => {
                    onUpdateTicket(ticket.id, { timerExpired: true, timerEndsAt: undefined });
                }, 0);
            }
        }
    }, [ticket?.timerEndsAt, ticket?.timerExpired, ticket?.id, onUpdateTicket]);

    // Interval for countdown
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isTimerActive) {
            interval = setInterval(() => {
                setTimerSeconds(prev => {
                    if (prev === null || prev <= 1) {
                        // Handle expiration via interval locally to be snappy, but relies on parent update for persistence
                        if (prev === 1) {
                            setIsTimerActive(false);
                            setIsTimerExpired(true);
                            const currentTicket = ticketRef.current;
                            const currentUpdateFn = onUpdateTicketRef.current;

                            if (currentTicket && currentUpdateFn) {
                                setTimeout(() => {
                                    currentUpdateFn(currentTicket.id, { timerExpired: true, timerEndsAt: undefined });
                                }, 0);
                            }
                        }
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isTimerActive]);


    const formatTimer = (seconds: number | null) => {
        if (seconds === null) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const startTimer = () => {
        if (!ticket || !onUpdateTicket) return;
        const endsAt = new Date(Date.now() + pendingTimerSeconds * 1000).toISOString();
        onUpdateTicket(ticket.id, { timerEndsAt: endsAt, timerExpired: false });
        // Optimistic update
        setTimerSeconds(pendingTimerSeconds);
        setIsTimerActive(true);
        setIsTimerExpired(false);
        setIsTimerOpen(false);
    };

    const stopTimer = () => {
        if (!ticket || !onUpdateTicket) return;
        onUpdateTicket(ticket.id, { timerEndsAt: undefined, timerExpired: false });
        setIsTimerActive(false);
        setIsTimerExpired(false);
        setTimerSeconds(null);
        setIsTimerOpen(false);
    };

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

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        final += transcript;
                    } else {
                        interim += transcript;
                    }
                }

                if (final) {
                    const newText = baseMessageRef.current + (baseMessageRef.current ? ' ' : '') + final;
                    setMessage(newText);
                    baseMessageRef.current = newText;
                    setInterimText("");
                } else if (interim) {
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
            baseMessageRef.current = message;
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


    const handleSend = () => {
        if (!ticket || (!message.trim() && attachments.length === 0) || replyMode === 'activity') return;

        // Convert File objects to names for the mock activity log
        const attachmentNames = attachments.map(f => f.name);

        onAddActivity(ticket.id, message, replyMode === 'internal' ? 'note' : 'reply', attachmentNames.length > 0 ? attachmentNames : undefined);
        setMessage("");
        setAttachments([]);
        stopTimer();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
        }
    };

    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const triggerFileInput = () => {
        fileInputRef.current?.click();
    };

    const handleOpenTransferModal = (mode: 'team' | 'user') => {
        setTransferModalInitialMode(mode);
        setIsTransferModalOpen(true);
    };

    const handleOpenCloseModal = (status: 'Completed' | 'Closed') => {
        setCloseStatus(status);
        setIsCloseModalOpen(true);
    };

    const filteredLog = useMemo(() => ticket?.activityLog?.filter(item => {
        if (replyMode === 'client') return item.type === 'reply';
        if (replyMode === 'internal') return item.type === 'note';
        return true; // activity mode shows all
    }) || [], [ticket?.activityLog, replyMode]);

    if (!ticket) {
        return (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground p-12 text-center bg-muted/5">
                <div className="w-16 h-16 rounded-full bg-muted/20 flex items-center justify-center mb-4">
                    <MessageSquare className="w-8 h-8 opacity-20" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-1">No Ticket Selected</h3>
                <p className="max-w-[250px] text-sm">Select a ticket from the list to view its full details and history.</p>
            </div>
        );
    }

    const currentTicket = ticket;


    const isClosed = ticket.status === 'Completed' || ticket.status === 'Closed';

    const getInitials = (name: string) => {
        if (!name) return "??";
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    };

    const metadataItems = [
        { label: "Account #", value: ticket.accountNumber || "N/A" },
        { label: "Creator", value: ticket.creator },
        { label: "Client", value: ticket.clientName || "N/A" },
        { label: "Owner", value: (ticket.owner && ticket.owner !== 'Pending') ? ticket.owner : "Unassigned" },
        { label: "Created", value: format(new Date(ticket.createdAt), "MMM d, yyyy") },
        { label: "Last Update", value: ticket.activityLog?.length ? formatDistanceToNow(new Date(ticket.activityLog[ticket.activityLog.length - 1].timestamp), { addSuffix: true }) : "N/A" },
    ];

    const getPriorityStyles = (priority: string) => {
        switch (priority) {
            case 'Low': return 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20';
            case 'Medium': return 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20';
            case 'High': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
            default: return 'bg-muted text-muted-foreground';
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Open': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
            case 'Awaiting Input': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';
            case 'Action Required': return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
            case 'Completed': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'Closed': return 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20';
            default: return 'bg-muted text-muted-foreground';
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex h-full flex-col bg-card/10"
        >
            {/* Header Section */}
            <div className="px-8 pt-6 pb-2 bg-card/30 backdrop-blur-sm">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3 mb-1">
                            <span className="text-sm font-mono font-bold tracking-widest text-muted-foreground/80 uppercase">
                                {ticket.id}
                            </span>
                            <div className="flex gap-2">
                                <Badge variant="outline" className={cn("text-xs font-bold px-2 py-0.5", getPriorityStyles(ticket.priority || ""))}>
                                    {ticket.priority}
                                </Badge>
                                <Badge variant="outline" className={cn("text-xs font-bold px-2 py-0.5", getStatusStyles(ticket.status || ""))}>
                                    {ticket.status}
                                </Badge>

                                {!isClosed && currentTicket.owner === 'You' && (
                                    <Popover open={isTimerOpen} onOpenChange={setIsTimerOpen}>
                                        <PopoverTrigger asChild>
                                            <button className={cn(
                                                "flex items-center gap-2 px-2.5 py-1 rounded-lg transition-all duration-300 ml-1 border shadow-sm",
                                                isTimerActive
                                                    ? "text-red-500 bg-red-500/10 border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.15)]"
                                                    : "text-foreground/70 bg-white/[0.03] border-white/10 hover:text-foreground hover:bg-white/10 hover:border-white/20",
                                                isTimerExpired ? "text-red-500 bg-red-500/20 border-red-500/50 animate-[pulse_3s_ease-in-out_infinite] shadow-[0_0_20px_rgba(239,68,68,0.25)]" : ""
                                            )}>
                                                {isTimerExpired ? <TimerOff className="h-[18px] w-[18px] text-red-500" /> : <Timer className={cn("h-[18px] w-[18px]", isTimerActive ? "text-red-500" : "text-inherit")} />}
                                                {(isTimerActive || isTimerExpired) && (
                                                    <span className={cn(
                                                        "text-sm font-mono tabular-nums font-bold",
                                                        isTimerActive ? "text-red-500" : "text-red-500"
                                                    )}>
                                                        {isTimerActive ? formatTimer(timerSeconds) : "Lapsed"}
                                                    </span>
                                                )}
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-72 bg-[#141414] border-white/20 p-0 overflow-hidden shadow-2xl backdrop-blur-md" align="start">
                                            <div className="p-4 space-y-4">
                                                <div className="relative group bg-white/[0.02] border border-white/5 rounded-xl overflow-hidden">
                                                    <div className="h-44 overflow-y-auto custom-scrollbar py-20 flex flex-col items-center gap-1">
                                                        {Array.from({ length: 60 }, (_, i) => i + 1).map(m => (
                                                            <button
                                                                key={m}
                                                                onClick={() => setPendingTimerSeconds(m * 60)}
                                                                className={cn(
                                                                    "w-full py-2 text-xs transition-all duration-200 shrink-0",
                                                                    Math.round(pendingTimerSeconds / 60) === m
                                                                        ? "text-primary font-bold scale-110 bg-primary/10"
                                                                        : "text-muted-foreground/30 hover:text-muted-foreground/60"
                                                                )}
                                                            >
                                                                {m} {m === 1 ? 'Minute' : 'Minutes'}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    {/* Center selection overlay */}
                                                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 pointer-events-none border-y border-primary/20 bg-primary/5 -z-1" />

                                                    {/* Edge Fades */}
                                                    <div className="absolute top-0 inset-x-0 h-14 bg-gradient-to-b from-[#141414] to-transparent pointer-events-none" />
                                                    <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-[#141414] to-transparent pointer-events-none" />
                                                </div>

                                                <Button
                                                    onClick={startTimer}
                                                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-10 shadow-[0_0_20px_rgba(var(--primary),0.2)]"
                                                >
                                                    {isTimerActive ? "Restart Timer" : "Start Timer"}
                                                </Button>
                                            </div>

                                            {(isTimerActive || isTimerExpired) && (
                                                <div className="p-2 bg-white/5 border-t border-white/5">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={stopTimer}
                                                        className="w-full text-red-500 hover:text-red-400 hover:bg-red-500/10 gap-2 h-9"
                                                    >
                                                        <TimerOff className="h-4 w-4" />
                                                        Stop Timer
                                                    </Button>
                                                </div>
                                            )}
                                        </PopoverContent>
                                    </Popover>
                                )}

                                {(isTimerActive || isTimerExpired) && ticket.owner !== 'You' && (
                                    <Timer className={cn(
                                        "h-4 w-4 ml-1",
                                        isTimerExpired ? "text-red-500 animate-[pulse_3s_ease-in-out_infinite]" : "text-primary opacity-70"
                                    )} />
                                )}
                            </div>
                        </div>
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">{ticket.title}</h2>
                    </div>


                    <div className="flex flex-wrap gap-2 shrink-0">
                        {!isClosed && ticket.owner === 'You' && (
                            <Button variant="outline" size="sm" onClick={() => onUnassign && onUnassign(ticket.id)} className="h-9 border-dashed px-4">
                                <span>Unassign</span>
                            </Button>
                        )}

                        {!isClosed && ticket.owner !== 'You' && (
                            <Button variant="secondary" size="sm" onClick={() => onAssignToMe && onAssignToMe(ticket.id)} className="h-9">
                                <span>Assign to Me</span>
                            </Button>
                        )}

                        {!isClosed && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className="h-9 px-4">
                                        <span>Reassign</span>
                                        <ChevronDown className="h-3 w-3 ml-1.5 opacity-70" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem onClick={() => handleOpenTransferModal('team')}>
                                        <span>Assign to Team</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleOpenTransferModal('user')}>
                                        <span>Assign to Individual</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {!isClosed && onCloseTicket && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button size="sm" variant="outline" className="h-9 px-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20 hover:text-emerald-500 hover:border-emerald-500/30">
                                        <span>Resolve</span>
                                        <ChevronDown className="h-3 w-3 ml-1.5 opacity-70" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem onClick={() => handleOpenCloseModal('Completed')}>
                                        <span>Mark Completed</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleOpenCloseModal('Closed')}>
                                        <span>Mark Closed</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>
                </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mt-2 px-8 border-b border-black/5 dark:border-white/5 pb-6">
                {metadataItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-1.5">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                            {item.label}
                        </span>
                        <span className="text-sm font-medium truncate text-foreground/90">
                            {item.value}
                        </span>
                    </div>
                ))}
            </div>

            {/* Scrollable Content Area */}
            <ScrollArea className="flex-1 m-4 mb-0 rounded-xl bg-background/40 border border-black/5 dark:border-white/5 overflow-x-hidden">
                <motion.div
                    className={cn(
                        "px-4 py-8 space-y-4",
                        ticketToTextMode ? "cursor-grab active:cursor-grabbing touch-pan-y" : ""
                    )}
                    drag={ticketToTextMode ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={{ left: 0.35, right: 0 }}
                >
                    {/* Description Section */}
                    {ticketToTextMode ? (
                        /* iMessage Style Description */
                        /* iMessage Style Description */
                        <div className="flex w-full flex-col items-start mb-4 relative group">
                            <span className="text-xs text-muted-foreground mb-1 ml-2">{ticket.creator}</span>
                            <div className="max-w-[75%] bg-zinc-200 dark:bg-zinc-800 px-4 py-2 rounded-2xl rounded-tl-none text-sm text-foreground relative">
                                {ticket.description || "No detailed description provided."}
                            </div>
                            <span className="absolute -right-16 top-1/2 mt-3 -translate-y-1/2 text-[10px] font-bold text-muted-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 md:opacity-100">
                                {format(new Date(ticket.createdAt), "h:mm a")}
                            </span>
                        </div>
                    ) : (
                        /* Standard Description */
                        <section className="flex flex-col gap-0">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                                    <span className="text-xs font-bold text-primary dark:text-white">
                                        {getInitials(ticket.creator)}
                                    </span>
                                </div>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-sm font-bold text-foreground">
                                        {ticket.creator}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter whitespace-nowrap">
                                        {format(new Date(ticket.createdAt), "MMM d, h:mm a")}
                                    </span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-0">
                                <div className="relative max-w-[90%] bg-transparent pl-7 pr-4 pb-2 pt-0 mt-1 rounded-2xl rounded-tl-none text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                                    {ticket.description || "No detailed description provided for this ticket."}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Activity Feed Section */}
                    <section className="space-y-5 pb-8">
                        <div className="space-y-5 relative">
                            {filteredLog?.length === 0 ? null : (
                                filteredLog?.map((bg, idx) => (
                                    <motion.div
                                        key={bg.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        className="relative group"
                                    >
                                        {ticketToTextMode ? (
                                            /* iMessage Style Message */
                                            <div className={cn(
                                                "flex w-full mb-2 flex-col relative group",
                                                bg.author === 'You' ? "items-end" : "items-start"
                                            )}>
                                                <span className={cn(
                                                    "text-xs text-muted-foreground mb-1",
                                                    bg.author === 'You' ? "text-right" : "text-left"
                                                )}>
                                                    {bg.author === 'You' ? 'Me' : bg.author}
                                                </span>
                                                {/* Text Bubble */}
                                                <div className="relative">
                                                    <div className={cn(
                                                        "max-w-[90%] w-auto inline-block px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words shadow-sm",
                                                        bg.author === 'You'
                                                            ? "bg-blue-500 text-white rounded-tr-none"
                                                            : "bg-zinc-200 dark:bg-zinc-800 text-foreground rounded-tl-none",
                                                        bg.type === 'note' && "bg-yellow-500/10 text-yellow-600 border border-yellow-500/20 italic",
                                                        bg.type === 'transfer' && "bg-transparent shadow-none text-center text-xs text-muted-foreground w-full italic"
                                                    )}>
                                                        {bg.message}
                                                    </div>
                                                    <span className="absolute -right-16 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 md:opacity-100">
                                                        {format(new Date(bg.timestamp), "h:mm a")}
                                                    </span>
                                                </div>
                                            </div>
                                        ) : (
                                            /* Standard Style Message */
                                            <div className="flex flex-col gap-0">
                                                <div className="flex items-center gap-2">
                                                    <div className={cn(
                                                        "h-8 w-8 rounded-full flex items-center justify-center border text-xs font-bold",
                                                        bg.author === 'You'
                                                            ? "bg-primary/20 border-primary/30 text-primary dark:text-white"
                                                            : "bg-muted border-border text-muted-foreground"
                                                    )}>
                                                        {getInitials(bg.author === 'You' ? 'Me' : bg.author)}
                                                    </div>
                                                    <span className="font-bold text-sm text-foreground">
                                                        {bg.author === 'You' ? 'Me' : bg.author}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground font-medium">
                                                        {formatDistanceToNow(new Date(bg.timestamp), { addSuffix: true })}
                                                    </span>
                                                    {bg.type === 'note' && (
                                                        <Badge variant="outline" className="text-[9px] h-4 py-0 bg-yellow-500/5 text-yellow-600 border-yellow-500/20">NOTE</Badge>
                                                    )}
                                                    {bg.type === 'transfer' && (
                                                        <Badge variant="outline" className="text-[9px] h-4 py-0 bg-blue-500/5 text-blue-600 border-blue-500/20">TRANSFER</Badge>
                                                    )}
                                                </div>
                                                <div className={cn(
                                                    "text-sm leading-relaxed pl-7 pr-4 pb-2 pt-0 mt-1 rounded-2xl rounded-tl-none whitespace-pre-wrap bg-transparent border-none w-fit max-w-[90%]",
                                                    bg.type === 'transfer' ? "text-muted-foreground italic font-medium bg-transparent border-none p-0 max-w-full" : "text-foreground/90",
                                                    bg.type === 'note' ? "italic opacity-90 border border-yellow-500/20 bg-yellow-500/5 px-4 py-3" : ""
                                                )}>
                                                    {replyMode === 'activity' ? (
                                                        bg.type === 'reply' ? `Replied to client: "${bg.message}"` :
                                                            bg.type === 'note' ? `Added internal note: "${bg.message}"` :
                                                                bg.message
                                                    ) : bg.message}
                                                </div>
                                                {bg.attachments && bg.attachments.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                        {bg.attachments.map((fileName, fIdx) => (
                                                            <div
                                                                key={fIdx}
                                                                onClick={() => setPreviewFile(fileName)}
                                                                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted/30 border border-white/5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer group/file"
                                                            >
                                                                <Paperclip className="h-3.5 w-3.5 group-hover/file:text-primary transition-colors" />
                                                                <span>{fileName}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </motion.div>
                                ))
                            )}
                        </div>
                    </section>
                </motion.div>
            </ScrollArea>

            {/* Interaction Footer */}
            <div className="px-4 py-4">
                <div className="space-y-4">
                    <div className="flex items-center gap-6 w-fit h-8 pl-3">
                        {[
                            { id: 'client', label: 'Reply to Client' },
                            { id: 'internal', label: 'Internal Note' },
                            { id: 'activity', label: 'All Activity' }
                        ].map((mode) => (
                            <button
                                key={mode.id}
                                onClick={() => setReplyMode(mode.id as any)}
                                className={cn(
                                    "text-xs transition-all duration-200",
                                    replyMode === mode.id
                                        ? "text-foreground font-bold brightness-125"
                                        : "text-muted-foreground font-semibold hover:text-foreground/80"
                                )}
                            >
                                {mode.label}
                            </button>
                        ))}
                        <button
                            className="text-xs font-semibold text-muted-foreground hover:text-foreground/80 transition-colors flex items-center gap-1.5"
                            title="Summarize thread"
                        >
                            Summarize
                        </button>
                        <button
                            className="text-xs font-semibold text-muted-foreground hover:text-foreground/80 transition-colors flex items-center gap-1.5"
                            title="Consult Maven"
                        >
                            Maven
                        </button>
                    </div>

                    <AnimatePresence mode="wait">
                        <div className="space-y-3">
                            <input
                                type="file"
                                multiple
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                            />

                            {/* Attachment Previews */}
                            {attachments.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {attachments.map((file, idx) => (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            key={`${file.name}-${idx}`}
                                            className="flex items-center gap-2 px-2 py-1 bg-primary/10 border border-primary/20 rounded-md text-[11px] font-medium text-primary dark:text-white"
                                        >
                                            <FileText className="h-3 w-3" />
                                            <span className="truncate max-w-[150px]">{file.name}</span>
                                            <button
                                                onClick={() => removeAttachment(idx)}
                                                className="p-0.5 hover:bg-primary/20 rounded-full transition-colors"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 5 }}
                                className="relative flex items-stretch gap-3 w-full"
                            >
                                <div className="relative flex-1 group">
                                    <textarea
                                        ref={textareaRef}
                                        value={isRecording ? message + (interimText ? (message ? ' ' : '') + interimText : '') : message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder={
                                            replyMode === 'activity' ? "Select Reply or Note to send a message..." :
                                                replyMode === 'internal' ? "Draft an internal-only note..." :
                                                    "Compose a message to the client..."
                                        }
                                        className={cn(
                                            "w-full min-h-[44px] max-h-[200px] rounded-xl border border-white/5 px-4 py-3 pb-10 text-sm transition-colors focus:border-primary/20 focus:bg-background !outline-none !ring-0 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none resize-none group-hover:border-white/10 overflow-y-auto custom-scrollbar bg-background/80",
                                            replyMode === 'activity' && "cursor-not-allowed"
                                        )}
                                        disabled={isClosed || replyMode === 'activity'}
                                    />
                                    <div className="absolute bottom-0.5 left-0.5 right-0.5 h-10 flex items-center justify-between px-2 bg-background/95 backdrop-blur-md rounded-b-xl border-t border-white/5">
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={triggerFileInput}
                                                className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-all disabled:opacity-30 disabled:hover:bg-transparent"
                                                title="Add attachment"
                                                disabled={isClosed || replyMode === 'activity'}
                                            >
                                                <Paperclip className="h-5 w-5" />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={toggleRecording}
                                                className={cn(
                                                    "p-1.5 rounded-lg transition-all disabled:opacity-30 disabled:hover:bg-transparent",
                                                    isRecording
                                                        ? "text-red-500 bg-red-500/10 animate-pulse"
                                                        : "text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10"
                                                )}
                                                title={isRecording ? "Stop recording" : "Voice to text"}
                                                disabled={isClosed || replyMode === 'activity'}
                                            >
                                                <Mic className={cn("h-5 w-5", isRecording && "fill-red-500")} />
                                            </button>
                                            <button
                                                onClick={handleSend}
                                                disabled={isRecording || (!message.trim() && attachments.length === 0) || isClosed || replyMode === 'activity'}
                                                className={cn(
                                                    "p-1.5 rounded-lg transition-all duration-200 disabled:opacity-30 disabled:hover:bg-transparent",
                                                    (!isRecording && (message.trim() || attachments.length > 0))
                                                        ? "text-emerald-500 hover:text-emerald-400 active:scale-90"
                                                        : "text-muted-foreground opacity-50 cursor-not-allowed"
                                                )}
                                                title="Send message"
                                            >
                                                <SendHorizontal className="h-5 w-5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </AnimatePresence>
                </div>
            </div>

            <TransferTicketModal
                ticket={currentTicket}
                isOpen={isTransferModalOpen}
                onClose={() => setIsTransferModalOpen(false)}
                onTransfer={onTransfer}
                initialMode={transferModalInitialMode}
            />

            {
                onCloseTicket && (
                    <CloseTicketModal
                        ticket={currentTicket}
                        isOpen={isCloseModalOpen}
                        onClose={() => setIsCloseModalOpen(false)}
                        initialStatus={closeStatus}
                        onConfirm={(status, msg, type) => onCloseTicket && onCloseTicket(currentTicket.id, status, msg, type)}
                    />
                )
            }

            <AnimatePresence>
                {previewFile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                        onClick={() => setPreviewFile(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative max-w-4xl w-full bg-[#0c0c0c] rounded-2xl border border-white/10 overflow-hidden shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between p-4 border-b border-white/5 bg-background/50">
                                <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-primary" />
                                    <span className="text-sm font-medium">{previewFile}</span>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground bg-white/5 px-2 py-0.5 rounded">Matrix Secure Viewer</span>
                                    <button
                                        onClick={() => setPreviewFile(null)}
                                        className="p-1 hover:bg-white/10 rounded-full transition-colors text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                            <div className="p-0 bg-black/20 flex items-center justify-center min-h-[300px]">
                                {previewFile.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i) || previewFile.toLowerCase().includes('screenshot') || previewFile.toLowerCase().includes('image') ? (
                                    <div className="relative group cursor-zoom-out" onClick={() => setPreviewFile(null)}>
                                        <img
                                            src="https://images.unsplash.com/photo-1593642532400-2682810df593?auto=format&fit=crop&q=80&w=1200"
                                            alt={previewFile || "File preview"}
                                            className="max-h-[75vh] w-auto object-contain"
                                        />
                                        <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                                            <p className="text-xs text-white/80 text-center">Click anywhere to close</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-4 py-20 text-muted-foreground w-full">
                                        <div className="p-6 bg-white/5 rounded-3xl mb-4">
                                            <FileText className="h-16 w-16 opacity-40 text-primary" />
                                        </div>
                                        <p className="text-sm font-medium text-foreground">Preview not available for this file type</p>
                                        <p className="text-xs max-w-xs text-center">We're unable to generate a preview for "{previewFile}". You can still download the original file.</p>
                                        <Button variant="outline" size="sm" className="mt-4 border-white/10 hover:bg-white/5">
                                            Download Original
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div >
    );
}

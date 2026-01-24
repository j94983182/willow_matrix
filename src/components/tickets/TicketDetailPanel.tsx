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
    Sparkles,
    Bold,
    Italic,
    List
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
    showExtendButton?: boolean;
}

export function TicketDetailPanel({ ticket, onTransfer, onAssignToMe, onUnassign, onAddActivity, onCloseTicket, onTimerExpiredChange, onUpdateTicket, showExtendButton }: TicketDetailPanelProps) {
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [transferModalInitialMode, setTransferModalInitialMode] = useState<'team' | 'user' | null>(null);
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [closeStatus, setCloseStatus] = useState<'Completed' | 'Closed'>('Completed');
    const { ticketToTextMode, setTicketToTextMode } = useSettings();
    const toggleTicketToTextMode = () => setTicketToTextMode(!ticketToTextMode);

    const [replyMode, setReplyMode] = useState<'internal' | 'client' | 'activity'>('client');
    const [message, setMessage] = useState("");
    const [attachments, setAttachments] = useState<File[]>([]);
    const [isRecording, setIsRecording] = useState(false);
    const [previewFile, setPreviewFile] = useState<string | null>(null);
    const [interimText, setInterimText] = useState("");
    const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
    const [pendingTimerSeconds, setPendingTimerSeconds] = useState(300);
    const [timerUnit, setTimerUnit] = useState<'seconds' | 'minutes' | 'days'>('minutes');
    const [isTimerOpen, setIsTimerOpen] = useState(false);
    const [isTimerActive, setIsTimerActive] = useState(false);
    const [isTimerExpired, setIsTimerExpired] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [isTitleExpanded, setIsTitleExpanded] = useState(false);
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

    const renderFormattedMessage = (text: string) => {
        const lines = text.split('\n');
        return (
            <div className="text-sm leading-relaxed">
                {lines.map((line, i) => {
                    if (line.trim().startsWith('- ')) {
                        return (
                            <div key={i} className="flex items-start gap-2 ml-2 mb-1">
                                <div className="h-1.5 w-1.5 rounded-full bg-current mt-1.5 opacity-60 shrink-0" />
                                <span>{renderInline(line.trim().substring(2))}</span>
                            </div>
                        );
                    }
                    if (!line.trim()) return <div key={i} className="h-2" />;
                    return <div key={i} className="mb-1">{renderInline(line)}</div>;
                })}
            </div>
        );
    };

    const renderInline = (text: string) => {
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, idx) => {
            if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
                return <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>;
            }
            const iParts = part.split(/(_.*?_)/g);
            return iParts.map((iPart, iIdx) => {
                if (iPart.startsWith('_') && iPart.endsWith('_') && iPart.length >= 2) {
                    return <em key={`${idx}-${iIdx}`} className="italic">{iPart.slice(1, -1)}</em>;
                }
                return iPart;
            });
        });
    };

    const insertFormat = (format: 'bold' | 'italic' | 'list') => {
        if (!textareaRef.current) return;

        const start = textareaRef.current.selectionStart;
        const end = textareaRef.current.selectionEnd;
        const text = message;
        const selection = text.substring(start, end);

        let newText = text;
        let newCursorPos = end;

        if (format === 'bold') {
            newText = text.substring(0, start) + "**" + selection + "**" + text.substring(end);
            newCursorPos = end + 4;
        } else if (format === 'italic') {
            newText = text.substring(0, start) + "_" + selection + "_" + text.substring(end);
            newCursorPos = end + 2;
        } else if (format === 'list') {
            const prefix = text.substring(0, start).endsWith('\n') || start === 0 ? '- ' : '\n- ';
            newText = text.substring(0, start) + prefix + selection + text.substring(end);
            newCursorPos = end + prefix.length;
        }

        setMessage(newText);

        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                textareaRef.current.setSelectionRange(
                    start + (format === 'list' ? (text.substring(0, start).endsWith('\n') || start === 0 ? 2 : 3) : format === 'bold' ? 2 : 1),
                    newCursorPos - (format === 'bold' ? 2 : format === 'italic' ? 1 : 0)
                );
            }
        }, 0);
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

        // Convert File objects to URLs for images (with name hash to preserve ext check) or keep names for others
        const attachmentData = attachments.map(f => {
            if (f.type.startsWith('image/')) {
                return URL.createObjectURL(f) + "#" + f.name;
            }
            return f.name;
        });

        onAddActivity(ticket.id, message, replyMode === 'internal' ? 'note' : 'reply', attachmentData.length > 0 ? attachmentData : undefined);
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



    const getStatusStyles = (status: string) => {
        switch (status) {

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
            {/* Collapsible Header Section */}
            <motion.div
                initial={false}
                animate={{
                    height: isScrolled ? 0 : 'auto',
                    opacity: isScrolled ? 0 : 1,
                    marginBottom: isScrolled ? 0 : '1rem'
                }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="overflow-hidden shrink-0"
            >
                {/* Header Section */}
                <div className="px-8 pt-4 pb-2 bg-card/30 backdrop-blur-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <h2
                                onClick={() => setIsTitleExpanded(!isTitleExpanded)}
                                className={cn(
                                    "text-xl font-bold tracking-tight text-foreground cursor-pointer transition-all hover:bg-black/5 dark:hover:bg-white/5 rounded px-1 -ml-1 shrink truncate",
                                    !isTitleExpanded && "truncate"
                                )}
                                title={!isTitleExpanded ? "Click to expand subject" : "Click to collapse"}
                            >
                                {ticket.title}
                            </h2>
                            <span className="text-sm font-mono font-bold tracking-widest text-muted-foreground/80 uppercase shrink-0">
                                {ticket.id}
                            </span>
                            <div className="flex gap-2">

                                <Badge variant="outline" className={cn("text-xs font-bold px-2 py-0.5", getStatusStyles(ticket.status || ""))}>
                                    {ticket.status}
                                </Badge>

                                {!isClosed && currentTicket.owner === 'You' && (
                                    <Popover open={isTimerOpen} onOpenChange={setIsTimerOpen}>
                                        <PopoverTrigger asChild>
                                            <button className={cn(
                                                "flex items-center gap-2 px-2.5 py-1 rounded-lg transition-all duration-300 ml-1",
                                                isTimerActive
                                                    ? "text-red-500 bg-red-500/10 border border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.15)]"
                                                    : "text-foreground/70 hover:text-foreground hover:bg-white/5",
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
                                        <PopoverContent className="w-80 p-4 bg-popover border-border shadow-xl" align="start">
                                            <div className="space-y-4">
                                                <div className="pb-2 text-center border-b border-black/5 dark:border-white/5">
                                                    <h4 className="text-lg font-bold text-foreground">Set Timer</h4>
                                                </div>

                                                <div className="grid grid-cols-3 gap-2">
                                                    {[5, 10, 15, 30, 45, 60].map((mins) => (
                                                        <button
                                                            key={mins}
                                                            onClick={() => {
                                                                setPendingTimerSeconds(mins * 60);
                                                                setTimerUnit('minutes');
                                                            }}
                                                            className={cn(
                                                                "flex flex-col items-center justify-center py-2.5 rounded-lg border transition-all duration-200",
                                                                pendingTimerSeconds === mins * 60
                                                                    ? "bg-primary text-primary-foreground border-primary font-bold ring-2 ring-primary/20"
                                                                    : "bg-secondary/50 text-secondary-foreground hover:bg-emerald-500/10 hover:text-emerald-500 border-transparent hover:border-emerald-500/20"
                                                            )}
                                                        >
                                                            <span className="text-lg font-bold">{mins}</span>
                                                            <span className="text-[10px] uppercase opacity-70 font-semibold">Mins</span>
                                                        </button>
                                                    ))}
                                                </div>

                                                <div className="flex items-center gap-3 pt-2">
                                                    <div className="relative flex-1">
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            value={
                                                                timerUnit === 'seconds' ? pendingTimerSeconds :
                                                                    timerUnit === 'minutes' ? Math.round(pendingTimerSeconds / 60) :
                                                                        Math.round(pendingTimerSeconds / 86400)
                                                            }
                                                            onChange={(e) => {
                                                                const val = parseInt(e.target.value) || 0;
                                                                const multiplier = timerUnit === 'seconds' ? 1 : timerUnit === 'minutes' ? 60 : 86400;
                                                                setPendingTimerSeconds(Math.max(1, val) * multiplier);
                                                            }}
                                                            className="w-full pl-3 pr-16 h-10 rounded-md border border-input bg-background text-sm font-medium focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all"
                                                        />
                                                        <button
                                                            onClick={() => {
                                                                setTimerUnit(prev => {
                                                                    if (prev === 'minutes') return 'days';
                                                                    if (prev === 'days') return 'seconds';
                                                                    return 'minutes';
                                                                });
                                                            }}
                                                            className="absolute right-1 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 px-2 py-1 rounded cursor-pointer transition-colors"
                                                        >
                                                            {timerUnit === 'seconds' ? 'sec' : timerUnit === 'minutes' ? 'min' : 'days'}
                                                        </button>
                                                    </div>
                                                    <Button
                                                        onClick={startTimer}
                                                        className="h-10 px-6 font-bold shadow-sm"
                                                    >
                                                        {isTimerActive ? "Restart" : "Start"}
                                                    </Button>
                                                </div>
                                            </div>

                                            {(isTimerActive || isTimerExpired) && (
                                                <div className="p-2 bg-white/5 border-t border-white/[0.02] dark:border-white/[0.01]">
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


                        <div className="flex flex-wrap gap-2 shrink-0">
                            {!isClosed && ticket.owner === 'You' && (
                                <Button variant="secondary" size="sm" onClick={() => onUnassign && onUnassign(ticket.id)} className="h-9 px-4">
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
                                        <Button variant="secondary" size="sm" className="h-9 px-4">
                                            <span>Reassign</span>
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
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mt-2 px-8 border-b border-black/5 dark:border-white/[0.01] pb-2">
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
            </motion.div>

            {/* Scrollable Content Area */}
            <div className="flex-1 mx-4 mb-0 mt-2 flex flex-col rounded-xl bg-white dark:bg-background/40 border border-black/5 dark:border-white/[0.01] overflow-hidden">

                <div
                    className="flex-1 w-full overflow-y-auto custom-scrollbar"
                    onScroll={(e) => {
                        const scrollTop = e.currentTarget.scrollTop;
                        if (scrollTop > 50 && !isScrolled) {
                            setIsScrolled(true);
                        } else if (scrollTop < 50 && isScrolled) {
                            setIsScrolled(false);
                        }
                    }}
                >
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
                        {ticketToTextMode && replyMode === 'client' ? (
                            /* iMessage Style Description */
                            /* iMessage Style Description */
                            <div className="flex w-full flex-col items-start mb-4 relative group">
                                <span className="text-xs text-black dark:text-muted-foreground mb-1 ml-2">{ticket.creator}</span>
                                <div
                                    className="max-w-[75%] bg-zinc-200 dark:bg-zinc-800 px-4 py-2 rounded-2xl rounded-tl-none text-sm text-foreground relative z-10 select-text cursor-text"
                                    onPointerDown={(e) => e.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onTouchStart={(e) => e.stopPropagation()}
                                >
                                    {ticket.description || "No detailed description provided."}
                                </div>
                                <span className="absolute top-1/2 -translate-y-1/2 -right-16 text-[10px] font-bold text-muted-foreground whitespace-nowrap">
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
                                        <span className="text-sm font-bold text-black dark:text-foreground">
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
                                    filteredLog?.map((bg, idx) => {
                                        // Audit Trail View for 'Activity' mode
                                        if (replyMode === 'activity') {
                                            return (
                                                <motion.div
                                                    key={bg.id}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: idx * 0.03 }}
                                                    className="flex items-center gap-4 py-2 px-2 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors rounded-lg"
                                                >
                                                    <div className="flex flex-col items-end min-w-[80px] shrink-0 gap-0.5">
                                                        <span className="text-xs font-mono text-muted-foreground/70">{format(new Date(bg.timestamp), "MMM d")}</span>
                                                        <span className="text-[10px] text-muted-foreground/50">{format(new Date(bg.timestamp), "HH:mm")}</span>
                                                    </div>

                                                    <div className={cn(
                                                        "h-8 w-8 rounded-full flex items-center justify-center shrink-0 border text-xs",
                                                        bg.type === 'note' ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-600" :
                                                            bg.type === 'transfer' ? "bg-blue-500/10 border-blue-500/20 text-blue-600" :
                                                                bg.type === 'reply' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600" :
                                                                    "bg-muted border-white/10 text-muted-foreground"
                                                    )}>
                                                        {bg.type === 'note' && <StickyNote className="h-3.5 w-3.5" />}
                                                        {bg.type === 'transfer' && <ArrowRightLeft className="h-3.5 w-3.5" />}
                                                        {bg.type === 'reply' && <SendHorizontal className="h-3.5 w-3.5" />}
                                                        {bg.type === 'status_change' && <CheckCircle2 className="h-3.5 w-3.5" />}
                                                    </div>

                                                    <div className="flex flex-col justify-center">
                                                        <div className="text-sm text-foreground/90 flex items-center gap-1.5">
                                                            <span className="font-semibold text-black dark:text-foreground">{bg.author === 'You' ? 'Me' : bg.author}</span>
                                                            <span className="text-muted-foreground font-normal">
                                                                {bg.type === 'reply' ? "replied to the client" :
                                                                    bg.type === 'note' ? "added an internal note" :
                                                                        bg.type === 'transfer' ? "reassigned the ticket" :
                                                                            bg.type === 'status_change' ? "changed the status" :
                                                                                "updated the ticket"}
                                                            </span>
                                                        </div>
                                                        {bg.type === 'transfer' && bg.message.toLowerCase().includes('transferred') && (
                                                            <span className="text-xs text-muted-foreground/60 italic truncate max-w-[300px]">{bg.message}</span>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            );
                                        }

                                        // Standard Chat / iMessage View for other modes
                                        return (
                                            <motion.div
                                                key={bg.id}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: idx * 0.05 }}
                                                className="relative group"
                                            >
                                                {ticketToTextMode && replyMode === 'client' ? (
                                                    /* iMessage Style Message */
                                                    <div className={cn(
                                                        "flex w-full mb-2 relative group",
                                                        bg.author === 'You' ? "justify-end" : "justify-start"
                                                    )}>
                                                        <div className={cn(
                                                            "flex flex-col max-w-[90%]",
                                                            bg.author === 'You' ? "items-end" : "items-start"
                                                        )}>
                                                            <span className={cn(
                                                                "text-xs text-black dark:text-muted-foreground mb-1 px-1",
                                                                bg.author === 'You' ? "text-right" : "text-left"
                                                            )}>
                                                                {bg.author === 'You' ? 'Me' : bg.author}
                                                            </span>
                                                            {/* Text Bubble */}
                                                            <div className="relative">
                                                                <div
                                                                    className={cn(
                                                                        "w-auto inline-block px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words shadow-sm relative z-10 select-text cursor-text",
                                                                        bg.author === 'You'
                                                                            ? "bg-blue-500 text-white rounded-tr-none"
                                                                            : "bg-zinc-200 dark:bg-zinc-800 text-foreground rounded-tl-none",
                                                                        bg.type === 'note' && "bg-yellow-500/10 text-yellow-600 border border-yellow-500/20 italic",
                                                                        bg.type === 'transfer' && "bg-transparent shadow-none text-center text-xs text-muted-foreground w-full italic"
                                                                    )}
                                                                    onPointerDown={(e) => e.stopPropagation()}
                                                                    onMouseDown={(e) => e.stopPropagation()}
                                                                    onTouchStart={(e) => e.stopPropagation()}
                                                                >
                                                                    {bg.message && <div className={cn("mb-1", bg.attachments?.length ? "mb-2" : "")}>{bg.message}</div>}

                                                                    {bg.attachments && bg.attachments.length > 0 && (
                                                                        <div className="flex flex-col gap-1.5 mt-1">
                                                                            {bg.attachments.map((fileName, fIdx) => {
                                                                                // Check for extension in string or hash
                                                                                const isImage = /\.(jpg|jpeg|png|gif|webp)(\?.*|#.*)?$/i.test(fileName);

                                                                                if (isImage) {
                                                                                    return (
                                                                                        <div key={fIdx} className="relative mt-1">
                                                                                            <img
                                                                                                src={fileName}
                                                                                                alt="attachment"
                                                                                                className="rounded-lg max-w-full h-auto object-cover max-h-[300px]"
                                                                                                onPointerDown={(e) => e.stopPropagation()}
                                                                                            />
                                                                                        </div>
                                                                                    );
                                                                                }

                                                                                return (
                                                                                    <div
                                                                                        key={fIdx}
                                                                                        className={cn(
                                                                                            "flex items-center gap-2 rounded-lg p-2 max-w-full overflow-hidden",
                                                                                            bg.author === 'You' ? "bg-white/20" : "bg-black/5 dark:bg-white/10"
                                                                                        )}
                                                                                    >
                                                                                        <div className={cn(
                                                                                            "flex items-center justify-center h-8 w-8 rounded bg-background/50 text-foreground shrink-0",
                                                                                            bg.author === 'You' ? "text-white/90" : "text-foreground/70"
                                                                                        )}>
                                                                                            <Paperclip className="h-4 w-4" />
                                                                                        </div>
                                                                                        <span className="text-xs truncate font-medium opacity-90">{fileName}</span>
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    )}

                                                                </div>
                                                            </div>
                                                        </div>
                                                        <span className="absolute top-1/2 -translate-y-1/2 -right-16 text-[10px] font-bold text-muted-foreground whitespace-nowrap">
                                                            {format(new Date(bg.timestamp), "h:mm a")}
                                                        </span>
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
                                                            <span className="font-bold text-sm text-black dark:text-foreground">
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
                                                            "text-sm leading-relaxed pl-7 pr-4 pb-2 pt-0 mt-1 rounded-2xl rounded-tl-none bg-transparent border-none w-fit max-w-[90%]",
                                                            bg.type === 'transfer' ? "text-muted-foreground italic font-medium bg-transparent border-none p-0 max-w-full" : "text-foreground/90",
                                                            bg.type === 'note' ? "italic opacity-90 border border-yellow-500/20 bg-yellow-500/5 px-4 py-3" : ""
                                                        )}>
                                                            {renderFormattedMessage(bg.message)}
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
                                        );
                                    })
                                )}
                            </div>
                        </section>
                    </motion.div>
                </div>
                <div className="flex justify-center py-2 shrink-0">
                    <div className="text-[10px] font-bold text-yellow-600 bg-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-500 px-3 py-0.5 rounded-full uppercase tracking-wider">
                        For Internal Use Only
                    </div>
                </div>
            </div>

            {/* Interaction Footer */}
            <div className="px-4 py-4">
                <div className="space-y-4">
                    <div className="flex items-center gap-6 w-fit h-8 pl-3">
                        {[
                            { id: 'client', label: 'Reply to Client' },
                            { id: 'internal', label: 'Internal Note' },
                            { id: 'activity', label: 'History' }
                        ].map((mode) => (
                            <button
                                key={mode.id}
                                onClick={() => setReplyMode(mode.id as 'internal' | 'client' | 'activity')}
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
                            onClick={toggleTicketToTextMode}
                            className={cn(
                                "text-xs font-semibold transition-colors flex items-center gap-1.5",
                                ticketToTextMode
                                    ? "text-foreground font-bold brightness-125"
                                    : "text-muted-foreground hover:text-foreground/80"
                            )}
                            title="Toggle Text Format UI"
                        >
                            Text Format
                        </button>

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
                                            "w-full min-h-[44px] max-h-[200px] rounded-xl border border-white/5 px-4 py-3 pb-10 text-sm transition-colors focus:border-primary/20 focus:bg-white dark:focus:bg-background !outline-none !ring-0 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none resize-none group-hover:border-white/10 overflow-y-auto custom-scrollbar bg-white dark:bg-background/80",
                                            replyMode === 'activity' && "cursor-not-allowed"
                                        )}
                                        disabled={isClosed || replyMode === 'activity'}
                                    />
                                    <div className="absolute bottom-0.5 left-0.5 right-0.5 h-10 flex items-center justify-between px-2 bg-white dark:bg-background/95 backdrop-blur-md rounded-b-xl border-t border-white/5 dark:border-white/[0.01]">
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={triggerFileInput}
                                                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                                                title="Attach file"
                                                disabled={isClosed || replyMode === 'activity'}
                                            >
                                                <Paperclip className="h-4 w-4" />
                                            </button>

                                            <div className="h-4 w-px bg-border/40 mx-1" />

                                            <button
                                                onClick={() => insertFormat('bold')}
                                                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                                                title="Bold"
                                                disabled={isClosed || replyMode === 'activity'}
                                            >
                                                <Bold className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() => insertFormat('italic')}
                                                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                                                title="Italic"
                                                disabled={isClosed || replyMode === 'activity'}
                                            >
                                                <Italic className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() => insertFormat('list')}
                                                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                                                title="Bulleted List"
                                                disabled={isClosed || replyMode === 'activity'}
                                            >
                                                <List className="h-3.5 w-3.5" />
                                            </button>
                                        </div>

                                        <div className="flex items-center gap-2">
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
                                                    "p-1.5 rounded-lg transition-all duration-200 disabled:hover:bg-transparent",
                                                    (!isRecording && (message.trim() || attachments.length > 0))
                                                        ? "text-emerald-500 hover:text-emerald-400 active:scale-90"
                                                        : "text-muted-foreground cursor-not-allowed"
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
                                    <span className="text-sm font-medium">{previewFile?.split('#').pop()}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={previewFile?.startsWith('blob:') ? previewFile.split('#')[0] : '#'}
                                        download={previewFile?.split('#').pop()}
                                        className={cn(
                                            "flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors",
                                            !previewFile?.startsWith('blob:') && "pointer-events-none opacity-50"
                                        )}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <ArrowRightLeft className="h-3.5 w-3.5 rotate-90" />
                                        Download
                                    </a>
                                    <div className="h-4 w-px bg-white/10 mx-2" />
                                    <button
                                        onClick={() => setPreviewFile(null)}
                                        className="p-1 hover:bg-white/10 rounded-full transition-colors text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                            <div className="p-0 bg-black/20 flex items-center justify-center min-h-[300px]">
                                {(() => {
                                    const fileName = previewFile || "";
                                    const isBlob = fileName.startsWith('blob:');
                                    const url = isBlob ? fileName.split('#')[0] : fileName;
                                    const cleanName = fileName.split('#').pop() || "";
                                    const isImage = /\.(jpg|jpeg|png|gif|webp)(\?.*|#.*)?$/i.test(fileName) || cleanName.toLowerCase().includes('screenshot') || cleanName.toLowerCase().includes('image');

                                    if (isImage) {
                                        return (
                                            <div className="relative group cursor-zoom-out w-full flex justify-center bg-black/40" onClick={() => setPreviewFile(null)}>
                                                <img
                                                    src={isBlob ? url : "https://images.unsplash.com/photo-1593642532400-2682810df593?auto=format&fit=crop&q=80&w=1200"}
                                                    alt={cleanName}
                                                    className="max-h-[75vh] w-auto object-contain"
                                                />
                                            </div>
                                        );
                                    }

                                    return (
                                        <div className="flex flex-col items-center gap-4 py-20 text-muted-foreground w-full">
                                            <div className="p-6 bg-white/5 rounded-3xl mb-4">
                                                <FileText className="h-16 w-16 opacity-40 text-primary" />
                                            </div>
                                            <p className="text-sm font-medium text-foreground">Preview not available for this file type</p>
                                            <p className="text-xs max-w-xs text-center text-muted-foreground/60">We're unable to generate a preview for "{cleanName}". You can still download the original file.</p>

                                            <a
                                                href={isBlob ? url : '#'}
                                                download={cleanName}
                                                className={cn(
                                                    "mt-4 flex items-center gap-2 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-sm font-medium transition-colors border border-primary/20",
                                                    !isBlob && "opacity-50 pointer-events-none"
                                                )}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                Download Original
                                            </a>
                                        </div>
                                    );
                                })()}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div >
    );
}

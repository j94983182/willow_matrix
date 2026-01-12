"use client";
import React, { useEffect, useState, useMemo, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import { useSearchParams, useRouter } from 'next/navigation';
import { contacts, TAGS, getTagColor, type Contact } from '@/data/contacts';
import { Button } from "@/components/ui/button";
import { Mic, Phone, PhoneOff, User, MoreVertical, ChevronRight, Search, X, Clock, Trash, Play, Pause, PhoneForwarded, ChevronLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import agentConfig from './vapi-agent-config.json';

export default function VoicePage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const clientId = searchParams?.get('clientId');

    const [client, setClient] = useState<Contact | null>(null);
    const [isCallActive, setIsCallActive] = useState(false);
    const [transcript, setTranscript] = useState<{ role: 'agent' | 'client', text: string }[]>([]);
    const [audioIntensity, setAudioIntensity] = useState(0.3);
    const [callDuration, setCallDuration] = useState(0);
    const [activeTab, setActiveTab] = useState<'transcript' | 'extracted' | 'listen' | 'history'>('history');
    const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
    const [isTopicMenuOpen, setIsTopicMenuOpen] = useState(false);
    const [isDeleteMode, setIsDeleteMode] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isBulkCallModalOpen, setIsBulkCallModalOpen] = useState(false);
    const [isContactMenuOpen, setIsContactMenuOpen] = useState(false);
    const [bulkSelectedContacts, setBulkSelectedContacts] = useState<string[]>([]);
    const [newTopicData, setNewTopicData] = useState({ title: '', dataPoints: '', context: '' });
    const [topics, setTopics] = useState(['Transition', 'Test', 'Annual Meeting']);
    const [callHistory, setCallHistory] = useState<{ name: string; duration: string; time: string; status: 'completed' | 'missed' }[]>([
        { name: "Alice Johnson", duration: "5:23", time: "2 hours ago", status: "completed" },
        { name: "Bob Smith", duration: "12:45", time: "Yesterday", status: "completed" },
        { name: "Diana Prince", duration: "0:00", time: "2 days ago", status: "missed" },
    ]);

    // Search & Filter State
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

    // Dialpad State
    const [dialpadInput, setDialpadInput] = useState("");

    const handleDialpadPress = (value: string) => {
        setDialpadInput(prev => prev + value);
        // If we were on a client, clearing it to switch to manual dial might be expected, 
        // but for now let's just update the input. 
        // If the user wants to dial manually, they likely shouldn't have a client selected 
        // or the UI should switch. 
        // Based on "when we select someones name... name/number populating", 
        // let's assume if client is set, we use that. If they type, we might clear client?
        if (client) setClient(null);
    };

    const handleBackspace = () => {
        setDialpadInput(prev => prev.slice(0, -1));
    };

    // Load client data
    useEffect(() => {
        if (clientId) {
            const found = contacts.find(c => c.id === clientId);
            if (found) setClient(found);
        } else {
            setClient(null);
        }
    }, [clientId]);

    // Close topic menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (isTopicMenuOpen) {
                const target = event.target as HTMLElement;
                if (!target.closest('.topic-menu-container')) {
                    setIsTopicMenuOpen(false);
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isTopicMenuOpen]);

    const filteredContacts = useMemo(() => {
        let result = contacts;
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
        }
        if (selectedTag) {
            result = result.filter(c => c.tags.includes(selectedTag));
        }
        return result;
    }, [searchQuery, selectedTag]);

    // Vapi Integration
    const [vapi, setVapi] = useState<Vapi | null>(null);
    const audioIntensityRef = useRef(0);

    useEffect(() => {
        const vapiInstance = new Vapi(process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || '');
        setVapi(vapiInstance);

        // Event Listeners
        vapiInstance.on('call-start', () => {
            setIsCallActive(true);
            setCallDuration(0);
        });

        vapiInstance.on('call-end', () => {
            setIsCallActive(false);
            // Add to call history logic could be moved here if we get duration from Vapi
        });

        vapiInstance.on('volume-level', (volume) => {
            setAudioIntensity(volume);
        });

        vapiInstance.on('message', (message: any) => {
            if (message.type === 'transcript' && message.transcriptType === 'final') {
                setTranscript(prev => [...prev, {
                    role: message.role === 'assistant' ? 'agent' : 'client',
                    text: message.transcript
                }]);
            }
        });

        vapiInstance.on('error', (e) => {
            console.error('Vapi Error:', e);
        });

        return () => {
            vapiInstance.stop();
            vapiInstance.removeAllListeners();
        };
    }, []);

    const [activePhoneCallId, setActivePhoneCallId] = useState<string | null>(null);

    // Poll for phone call status
    useEffect(() => {
        if (!activePhoneCallId || !isCallActive) return;

        const interval = setInterval(async () => {
            try {
                const res = await fetch(`/api/vapi/calls/${activePhoneCallId}`);
                if (res.ok) {
                    const data = await res.json();


                    // Sync transcript if available
                    if (data.messages && Array.isArray(data.messages)) {
                        const newTranscript = data.messages
                            .filter((msg: any) => {
                                // Filter out system messages - only show user and bot/assistant
                                return msg.role === 'assistant' || msg.role === 'user' || msg.role === 'bot';
                            })
                            .map((msg: any) => {
                                // Extract text from various possible fields
                                let text = '';
                                if (msg.message) {
                                    text = msg.message;
                                } else if (msg.content) {
                                    text = msg.content;
                                } else if (msg.text) {
                                    text = msg.text;
                                }

                                // Determine the role for display
                                const displayRole = (msg.role === 'assistant' || msg.role === 'bot') ? 'agent' : 'client';

                                return {
                                    role: displayRole as 'agent' | 'client',
                                    text: text
                                };
                            })
                            .filter((t: any) => t.text && t.text.trim() !== ''); // Filter empty

                        // Update transcript if we have new messages
                        if (newTranscript.length > 0) {
                            setTranscript(newTranscript);
                        }
                    }


                    // Also try to extract from transcript field if messages don't exist
                    if (data.transcript && (!data.messages || data.messages.length === 0)) {
                        // Some Vapi responses might have a transcript field
                        if (typeof data.transcript === 'string') {
                            setTranscript([{ role: 'agent', text: data.transcript }]);
                        }
                    }

                    if (data.status === 'ended' || data.status === 'completed') {
                        setIsCallActive(false);
                        setActivePhoneCallId(null);

                        // Add to history if we have client info
                        if (client) {
                            // We can try to get actual duration from data if available, or use our counter
                            // data.durationSeconds might be available from Vapi
                            const durationSeconds = data.analysis?.durationSeconds || callDuration;

                            const minutes = Math.floor(durationSeconds / 60);
                            const seconds = Math.floor(durationSeconds % 60); // Ensure integer
                            const durationStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

                            setCallHistory(prev => [{
                                name: client.name,
                                duration: durationStr,
                                time: "Just now",
                                status: "completed"
                            }, ...prev]);
                        }
                    }
                }
            } catch (error) {
                console.error("Error polling call status:", error);
            }
        }, 3000); // Poll every 3 seconds

        return () => clearInterval(interval);
    }, [activePhoneCallId, isCallActive, client, callDuration]);

    const handleStartCall = () => {
        if (!vapi) return;
        setTranscript([{ role: 'agent', text: agentConfig.firstMessage.replace(/^"|"$/g, '') }]);
        // Use assistant ID from env or fallback
        const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || '';
        if (!assistantId) {
            alert('Please set NEXT_PUBLIC_VAPI_ASSISTANT_ID in .env.local');
            return;
        }
        vapi.start(assistantId);
    };

    const handlePhoneCall = async () => {
        const phoneNumber = client?.phone || dialpadInput;

        if (!phoneNumber) {
            alert("No phone number selected or entered.");
            return;
        }

        const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || '';
        if (!assistantId) {
            alert('Please set NEXT_PUBLIC_VAPI_ASSISTANT_ID in .env.local');
            return;
        }

        try {
            // Reset transcript for the new outbound call
            setTranscript([]);
            const res = await fetch('/api/vapi/make-call', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerNumber: phoneNumber,
                    assistantId: assistantId,
                })
            });

            const data = await res.json();
            if (!res.ok) {
                console.error("Call failed", data);
                alert(`Failed to start call: ${data.error || 'Unknown error'}`);
                setTranscript([{ role: 'agent', text: `Error: ${data.error}` }]);
            } else {
                setIsCallActive(true);
                if (data.id) {
                    setActivePhoneCallId(data.id);
                }
                // Switch to transcript tab automatically when call starts
                setActiveTab('transcript');
            }
        } catch (error) {
            console.error(error);
            alert("Error initiating call");
            setTranscript([{ role: 'agent', text: "Error initiating call" }]);
        }
    };

    const handleEndCall = () => {
        if (vapi) {
            vapi.stop();
        }
        // Logic handled in 'call-end' listener
        if (client) {
            const minutes = Math.floor(callDuration / 60);
            const seconds = callDuration % 60;
            const durationStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            setCallHistory(prev => [{
                name: client.name,
                duration: durationStr,
                time: "Just now",
                status: "completed"
            }, ...prev]);
        }
    };

    // Call timer
    useEffect(() => {
        if (!isCallActive) return;

        const timer = setInterval(() => {
            setCallDuration(prev => prev + 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [isCallActive]);


    const formatCallDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex items-stretch h-full py-10 px-6 gap-6 text-foreground">

            {/* 1. LEFT CARD: Contacts */}
            <div className="w-96 h-full flex flex-col bg-background rounded-xl border border-zinc-200 dark:border-zinc-800/30 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/30 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-foreground px-1">Contacts</h2>
                    <div className="relative">
                        <button
                            onClick={() => setIsContactMenuOpen(!isContactMenuOpen)}
                            className="p-1 hover:bg-muted rounded transition-colors"
                        >
                            <MoreVertical className="h-4 w-4 text-muted-foreground" />
                        </button>
                        {isContactMenuOpen && (
                            <div className="absolute right-0 mt-2 w-32 bg-background border border-zinc-200 dark:border-zinc-800/30 rounded-lg shadow-lg z-10">
                                <button
                                    onClick={() => {
                                        setIsBulkCallModalOpen(true);
                                        setIsContactMenuOpen(false);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
                                >
                                    Bulk Call
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/30 space-y-3">
                    <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search contacts..."
                            className="pl-8 bg-background"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button onClick={() => setSearchQuery("")} className="absolute right-2 top-2.5 hover:text-foreground text-muted-foreground">
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2 pb-2">
                        <button
                            onClick={() => setSelectedTag(null)}
                            className={cn(
                                "whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium border transition-colors",
                                !selectedTag ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-zinc-200 dark:border-zinc-800 hover:border-primary/50"
                            )}
                        >
                            All
                        </button>
                        {TAGS.map(tag => (
                            <button
                                key={tag}
                                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                                className={cn(
                                    "whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium border transition-colors",
                                    selectedTag === tag ? "ring-2 ring-primary ring-offset-1" : "opacity-80 hover:opacity-100",
                                    getTagColor(tag)
                                )}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2">
                    {filteredContacts.length === 0 ? (
                        <div className="text-center py-8 text-sm text-muted-foreground">No contacts found</div>
                    ) : (
                        <div className="space-y-1">
                            {filteredContacts.map(c => {
                                const isActive = client?.id === c.id;
                                return (
                                    <button
                                        key={c.id}
                                        onClick={() => router.push(`/agents/voice?clientId=${c.id}`)}
                                        className={cn(
                                            "w-full text-left p-3 rounded-lg text-sm transition-colors flex items-center justify-between group",
                                            isActive ? "bg-primary/10 text-foreground font-semibold" : "hover:bg-muted text-muted-foreground hover:text-foreground font-medium"
                                        )}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium truncate">{c.name}</div>
                                            <div className="text-xs opacity-70 truncate">{c.phone}</div>
                                            <div className="text-xs opacity-70 truncate">{c.email}</div>
                                        </div>
                                        {isActive && <ChevronRight className="h-4 w-4 opacity-50" />}
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* 2. MIDDLE CARD: Transcript & Data */}
            <div className="flex flex-1 flex-col bg-background rounded-xl border border-zinc-200 dark:border-zinc-800/30 shadow-sm overflow-hidden min-h-0">
                <div className="flex items-center border-b border-zinc-200 dark:border-zinc-800/30 bg-background">
                    <button
                        onClick={() => setActiveTab('history')}
                        className={cn(
                            "flex-1 py-3 text-base transition-colors font-semibold",
                            activeTab === 'history'
                                ? "border-b-2 border-primary text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        Call History
                    </button>
                    <button
                        onClick={() => setActiveTab('transcript')}
                        className={cn(
                            "flex-1 py-3 text-base transition-colors font-semibold",
                            activeTab === 'transcript'
                                ? "border-b-2 border-primary text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        Transcript
                    </button>
                    <button
                        onClick={() => setActiveTab('extracted')}
                        className={cn(
                            "flex-1 py-3 text-base transition-colors font-semibold",
                            activeTab === 'extracted'
                                ? "border-b-2 border-primary text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        Extracted Data
                    </button>
                    <button
                        onClick={() => setActiveTab('listen')}
                        className={cn(
                            "flex-1 py-3 text-base transition-colors font-semibold",
                            activeTab === 'listen'
                                ? "border-b-2 border-primary text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        Listen
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
                    {activeTab === 'transcript' && (
                        !client ? (
                            <div />
                        ) : transcript.length === 0 ? (
                            isCallActive ? (
                                <div className="text-sm text-muted-foreground text-center py-10">
                                    <div className="animate-pulse space-y-2">
                                        <p className="font-medium">Call in progress...</p>
                                        <p className="text-xs">Waiting for conversation to populate</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground text-center py-10">Start a call to see transcription.</p>
                            )
                        ) : (
                            transcript.map((msg, idx) => (
                                <div key={idx} className={cn("flex flex-col gap-1 max-w-[90%]", msg.role === 'agent' ? "self-end items-end ml-auto" : "self-start items-start")}>
                                    <span className="text-[10px] uppercase text-muted-foreground font-bold">{msg.role}</span>
                                    <div className={cn("p-3 rounded-xl text-sm", msg.role === 'agent' ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted rounded-bl-none")}>
                                        {msg.text}
                                    </div>
                                </div>
                            ))
                        )
                    )}

                    {activeTab === 'extracted' && (
                        <p className="text-sm text-muted-foreground text-center py-10">Extracted data will appear here.</p>
                    )}

                    {activeTab === 'listen' && (
                        <div className="flex flex-col h-full">
                            {/* Recording Info Header */}
                            <div className="p-6 text-center space-y-2 border-b border-zinc-200 dark:border-zinc-800/30">
                                <h3 className="text-xl font-semibold text-foreground">{client?.name || "Unknown Client"}</h3>
                                <p className="text-sm text-muted-foreground">Recorded {client ? "Yesterday at 2:30 PM" : "No recording selected"}</p>
                                <div className="text-2xl font-mono pt-2 text-foreground">12:45</div>
                            </div>

                            {/* Player Controls */}
                            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                                <button
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className={cn(
                                        "w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg hover:scale-105",
                                        isPlaying ? "bg-red-500 hover:bg-red-600" : "bg-primary hover:bg-primary/90"
                                    )}
                                >
                                    {isPlaying ? (
                                        <Pause className="h-8 w-8 text-white" />
                                    ) : (
                                        <Play className="h-8 w-8 text-primary-foreground ml-1" />
                                    )}
                                </button>
                                <div className="text-sm text-muted-foreground font-medium">
                                    {isPlaying ? "Playing..." : "Click to Play"}
                                </div>
                            </div>
                            <div className="flex items-end justify-between w-full px-8 h-64 pb-8">
                                {[...Array(40)].map((_, i) => {
                                    const colors = [
                                        'bg-emerald-500',
                                        'bg-yellow-500',
                                        'bg-teal-500',
                                        'bg-blue-500',
                                        'bg-purple-500',
                                        'bg-pink-500',
                                        'bg-indigo-500',
                                        'bg-orange-500',
                                        'bg-red-500',
                                        'bg-cyan-500',
                                        'bg-violet-500',
                                        'bg-rose-500',
                                    ];
                                    const color = colors[i % colors.length];
                                    const baseHeight = 20 + (Math.sin(i * 0.5) * 15);
                                    const randomFactor = Math.random() * 0.4 + 0.8;
                                    const height = baseHeight + (audioIntensity * 80 * randomFactor);

                                    return (
                                        <div
                                            key={i}
                                            className={`w-1.5 ${color} rounded-full transition-all duration-150`}
                                            style={{
                                                height: `${height}%`,
                                                opacity: 0.8
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeTab === 'history' && (
                        <div className="space-y-2">
                            {callHistory.map((call, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setActiveTab('transcript')}
                                    className="w-full text-left p-4 border border-zinc-200 dark:border-zinc-800/30 rounded-lg hover:bg-muted/50 transition-colors"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="font-medium text-sm">{call.name}</div>
                                            <div className="text-xs text-muted-foreground mt-1">{call.time}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className={cn("text-sm font-medium", call.status === 'missed' ? "text-red-500" : "text-green-500")}>
                                                {call.duration}
                                            </div>
                                            <div className="text-xs text-muted-foreground mt-1">
                                                {call.status === 'missed' ? 'Missed' : 'Completed'}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* 3. RIGHT COLUMN: Topic Selection + iPhone Call Interface */}
            <div className="w-96 h-full flex flex-col gap-6">
                {/* Topic Selection Card */}
                <div className="bg-background rounded-xl border border-zinc-200 dark:border-zinc-800/30 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/30 flex items-center justify-between">
                        <h3 className="text-base font-semibold text-foreground">Topic</h3>
                        <div className="relative topic-menu-container">
                            <button
                                onClick={() => setIsTopicMenuOpen(!isTopicMenuOpen)}
                                className="p-1 hover:bg-muted rounded transition-colors"
                            >
                                <MoreVertical className="h-4 w-4 text-muted-foreground" />
                            </button>
                            {isTopicMenuOpen && (
                                <div className="absolute right-0 mt-2 w-32 bg-background border border-zinc-200 dark:border-zinc-800/30 rounded-lg shadow-lg z-10">
                                    <button
                                        onClick={() => {
                                            setIsCreateModalOpen(true);
                                            setIsTopicMenuOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsDeleteMode(!isDeleteMode);
                                            setIsTopicMenuOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors text-red-500"
                                    >
                                        {isDeleteMode ? 'Done' : 'Delete'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="p-4 space-y-2">
                        {topics.map((topic) => (
                            <div key={topic} className="flex gap-2">
                                <button
                                    onClick={() => setSelectedTopic(topic)}
                                    className={cn(
                                        "flex-1 p-3 rounded-lg text-sm font-medium transition-colors text-left",
                                        selectedTopic === topic
                                            ? "bg-muted text-foreground font-semibold"
                                            : "hover:bg-muted/50 text-foreground"
                                    )}
                                >
                                    {topic}
                                </button>
                                {isDeleteMode && (
                                    <button
                                        onClick={() => {
                                            setTopics(topics.filter(t => t !== topic));
                                            if (selectedTopic === topic) setSelectedTopic(null);
                                        }}
                                        className="p-3 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
                                    >
                                        <Trash className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex-1 flex items-end h-full">
                    {/* Dialpad Interface */}
                    <div className="bg-background rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden h-[540px] w-full flex flex-col items-center p-6 relative">
                        {/* Display Area */}
                        <div className="w-full mb-6 text-center space-y-1 min-h-[80px] flex flex-col justify-center">
                            {client ? (
                                <>
                                    <h2 className="text-2xl font-semibold text-foreground">{client.name}</h2>
                                    <p className="text-muted-foreground font-mono text-lg">{client.phone}</p>
                                </>
                            ) : (
                                <input
                                    type="text"
                                    value={dialpadInput}
                                    onChange={(e) => setDialpadInput(e.target.value)}
                                    placeholder="Enter a name or number..."
                                    className="bg-transparent border-none text-center text-2xl font-semibold placeholder:text-muted-foreground/50 w-full focus:outline-none text-foreground"
                                    autoFocus
                                />
                            )}
                        </div>

                        {/* Dialpad Grid */}
                        <div className="grid grid-cols-3 gap-x-8 gap-y-4 mb-8">
                            {[
                                { num: '1', sub: '' },
                                { num: '2', sub: 'ABC' },
                                { num: '3', sub: 'DEF' },
                                { num: '4', sub: 'GHI' },
                                { num: '5', sub: 'JKL' },
                                { num: '6', sub: 'MNO' },
                                { num: '7', sub: 'PQRS' },
                                { num: '8', sub: 'TUV' },
                                { num: '9', sub: 'WXYZ' },
                                { num: '*', sub: '' },
                                { num: '0', sub: '+' },
                                { num: '#', sub: '' },
                            ].map(btn => (
                                <button
                                    key={btn.num}
                                    onClick={() => handleDialpadPress(btn.num)}
                                    className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex flex-col items-center justify-center transition-all active:scale-95"
                                >
                                    <span className="text-2xl font-medium text-foreground">{btn.num}</span>
                                    {btn.sub && <span className="text-[10px] uppercase font-bold text-muted-foreground -mt-1">{btn.sub}</span>}
                                </button>
                            ))}
                        </div>

                        {/* Call Button Row */}
                        <div className="flex items-center justify-center gap-8 w-full px-4">
                            {/* Empty or Backspace on Left (to center call button) */}
                            <div className="w-16 flex justify-center">
                                {(dialpadInput && !client) && (
                                    <button
                                        onClick={handleBackspace}
                                        className="h-16 w-16 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        <ChevronLeft className="h-8 w-8" />
                                    </button>
                                )}
                            </div>

                            {/* Main Call Button */}
                            <button
                                onClick={isCallActive ? handleEndCall : handlePhoneCall}
                                className={cn(
                                    "w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95",
                                    isCallActive
                                        ? "bg-red-500 hover:bg-red-600"
                                        : (client || dialpadInput) ? "bg-blue-500 hover:bg-blue-600" : "bg-zinc-200 dark:bg-zinc-800 cursor-not-allowed opacity-50"
                                )}
                                disabled={!isCallActive && !client && !dialpadInput}
                            >
                                {isCallActive ? (
                                    <PhoneOff className="h-10 w-10 text-white fill-current" />
                                ) : (
                                    <Phone className="h-10 w-10 text-white fill-current" />
                                )}
                            </button>

                            {/* Empty Space on Right (to balance) */}
                            <div className="w-16" />
                        </div>

                        {/* Status / Duration */}
                        <div className="mt-6 h-6 text-center">
                            {isCallActive && (
                                <div className="text-green-500 font-medium animate-pulse flex items-center justify-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-500" />
                                    {formatCallDuration(callDuration)}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Create Topic Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
                    <div className="bg-background rounded-xl w-[500px] border border-zinc-200 dark:border-zinc-800 shadow-xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold">Create New Topic</h3>
                            <button onClick={() => setIsCreateModalOpen(false)}><X className="h-5 w-5 text-muted-foreground hover:text-foreground" /></button>
                        </div>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Topic Title</label>
                                <Input
                                    placeholder="e.g. Quarterly Review"
                                    value={newTopicData.title}
                                    onChange={e => setNewTopicData({ ...newTopicData, title: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Data Points Needed</label>
                                <Textarea
                                    placeholder="List the information to collect..."
                                    value={newTopicData.dataPoints}
                                    onChange={e => setNewTopicData({ ...newTopicData, dataPoints: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Context / Explanation</label>
                                <Textarea
                                    placeholder="Explain why we are making this call..."
                                    className="h-24"
                                    value={newTopicData.context}
                                    onChange={e => setNewTopicData({ ...newTopicData, context: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
                            <Button onClick={() => {
                                if (newTopicData.title) {
                                    setTopics([...topics, newTopicData.title]);
                                    setNewTopicData({ title: '', dataPoints: '', context: '' });
                                    setIsCreateModalOpen(false);
                                }
                            }}>Create Topic</Button>
                        </div>
                    </div>
                </div>
            )}
            {/* Bulk Call Modal */}
            {isBulkCallModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
                    <div className="bg-background rounded-xl w-[600px] border border-zinc-200 dark:border-zinc-800 shadow-xl p-6 space-y-4 max-h-[80vh] flex flex-col">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold">Bulk Call Clients</h3>
                            <button onClick={() => setIsBulkCallModalOpen(false)}><X className="h-5 w-5 text-muted-foreground hover:text-foreground" /></button>
                        </div>

                        {/* Filter Tags */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Quick Select by Tag</label>
                            <div className="flex flex-wrap gap-2">
                                {TAGS.map(tag => (
                                    <button
                                        key={tag}
                                        onClick={() => {
                                            const tagContacts = contacts.filter(c => c.tags.includes(tag)).map(c => c.id);
                                            const allSelected = tagContacts.every(id => bulkSelectedContacts.includes(id));
                                            if (allSelected) {
                                                setBulkSelectedContacts(bulkSelectedContacts.filter(id => !tagContacts.includes(id)));
                                            } else {
                                                const newIds = tagContacts.filter(id => !bulkSelectedContacts.includes(id));
                                                setBulkSelectedContacts([...bulkSelectedContacts, ...newIds]);
                                            }
                                        }}
                                        className={cn(
                                            "text-xs px-2 py-1 rounded-full border transition-all",
                                            getTagColor(tag),
                                            "opacity-70 hover:opacity-100"
                                        )}
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Contact List */}
                        <div className="flex-1 overflow-y-auto border rounded-md p-2 space-y-1">
                            {contacts.map(contact => (
                                <div key={contact.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-md">
                                    <Checkbox
                                        checked={bulkSelectedContacts.includes(contact.id)}
                                        onCheckedChange={(checked) => {
                                            if (checked) {
                                                setBulkSelectedContacts([...bulkSelectedContacts, contact.id]);
                                            } else {
                                                setBulkSelectedContacts(bulkSelectedContacts.filter(id => id !== contact.id));
                                            }
                                        }}
                                        id={`contact-${contact.id}`}
                                    />
                                    <label htmlFor={`contact-${contact.id}`} className="flex-1 cursor-pointer">
                                        <div className="font-medium text-sm">{contact.name}</div>
                                        <div className="text-xs text-muted-foreground flex gap-2">
                                            {contact.tags.map(tag => (
                                                <span key={tag} className={cn("px-1 rounded-sm text-[10px]", getTagColor(tag))}>{tag}</span>
                                            ))}
                                        </div>
                                    </label>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="flex justify-between items-center pt-2">
                            <div className="text-sm text-muted-foreground">
                                {bulkSelectedContacts.length} clients selected
                            </div>
                            <div className="flex gap-3">
                                <Button variant="outline" onClick={() => setIsBulkCallModalOpen(false)}>Cancel</Button>
                                <Button
                                    disabled={bulkSelectedContacts.length === 0}
                                    onClick={() => {
                                        // Mock Action
                                        setIsBulkCallModalOpen(false);
                                        // Reset selection? Maybe keep it for next time?
                                        setBulkSelectedContacts([]);
                                    }}
                                >
                                    Start Calls
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

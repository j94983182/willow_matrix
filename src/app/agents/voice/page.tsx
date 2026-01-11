"use client";
import React, { useEffect, useState, useMemo, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import { useSearchParams, useRouter } from 'next/navigation';
import { contacts, TAGS, getTagColor, type Contact } from '@/data/contacts';
import { Button } from "@/components/ui/button";
import { Mic, Phone, PhoneOff, User, MoreVertical, ChevronRight, Search, X, Clock, Trash, Play, Pause, PhoneForwarded } from "lucide-react";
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
                            .filter((msg: any) => msg.role === 'assistant' || msg.role === 'user')
                            .map((msg: any) => ({
                                role: msg.role === 'assistant' ? 'agent' : 'client',
                                text: msg.message || msg.content || ""
                            }))
                            .filter((t: any) => t.text); // Filter empty

                        // Avoid unnecessary updates if length is same (simple check)
                        setTranscript(prev => {
                            if (prev.length === newTranscript.length) return prev;
                            return newTranscript;
                        });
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
        if (!client?.phone) {
            alert("Client has no phone number.");
            return;
        }

        const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || '';
        if (!assistantId) {
            alert('Please set NEXT_PUBLIC_VAPI_ASSISTANT_ID in .env.local');
            return;
        }

        try {
            setTranscript([{ role: 'agent', text: `Initiating phone call to ${client.phone}...` }]);
            const res = await fetch('/api/vapi/make-call', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerNumber: client.phone,
                    assistantId: assistantId,
                })
            });

            const data = await res.json();
            if (!res.ok) {
                console.error("Call failed", data);
                alert(`Failed to start call: ${data.error || 'Unknown error'}`);
                setTranscript(prev => [...prev, { role: 'agent', text: `Error: ${data.error}` }]);
            } else {
                setIsCallActive(true);
                if (data.id) {
                    setActivePhoneCallId(data.id);
                }
                setTranscript(prev => [...prev, { role: 'agent', text: "Calling..." }]);
            }
        } catch (error) {
            console.error(error);
            alert("Error initiating call");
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
            <div className="flex flex-1 flex-col bg-background rounded-xl border border-zinc-200 dark:border-zinc-800/30 shadow-sm overflow-hidden">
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

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {activeTab === 'transcript' && (
                        !client ? (
                            <div />
                        ) : transcript.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-10">Start a call to see transcription.</p>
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

                <div className="flex-1 flex items-end">
                    {/* iPhone Call Interface */}
                    <div className="bg-background rounded-3xl border-8 border-zinc-900 dark:border-zinc-800 shadow-2xl overflow-hidden h-[500px] w-full flex flex-col">
                        {/* iPhone Screen */}
                        <div className="flex-1 bg-gradient-to-b from-zinc-900 to-black text-white flex flex-col">
                            {/* Top Section - Contact Info */}
                            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 p-8">
                                {client ? (
                                    <>
                                        <div className="w-24 h-24 rounded-full bg-zinc-700 flex items-center justify-center text-3xl font-semibold">
                                            {client.name.charAt(0)}
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-semibold">{client.name}</h2>
                                            <p className="text-zinc-400 text-sm mt-1">
                                                {isCallActive ? formatCallDuration(callDuration) : client.phone}
                                            </p>
                                            {isCallActive && (
                                                <p className="text-green-400 text-sm mt-2 animate-pulse">Connected</p>
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-zinc-500 text-center">
                                        <User className="h-16 w-16 mx-auto mb-4 opacity-30" />
                                        <p>Select a contact</p>
                                    </div>
                                )}
                            </div>

                            {/* Call Controls - Bottom */}
                            {client && (
                                <div className="flex justify-center gap-6 pb-6 pt-4">
                                    {!isCallActive ? (
                                        <div className="flex gap-4">
                                            <button
                                                onClick={handleStartCall}
                                                disabled={!selectedTopic}
                                                title="Start Web Call"
                                                className={cn(
                                                    "w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all",
                                                    selectedTopic
                                                        ? "bg-green-500 hover:bg-green-600"
                                                        : "bg-zinc-600 cursor-not-allowed opacity-50"
                                                )}
                                            >
                                                <Phone className="h-7 w-7 text-white" />
                                            </button>
                                            <button
                                                onClick={handlePhoneCall}
                                                disabled={!selectedTopic || !client.phone}
                                                title="Call Phone Number"
                                                className={cn(
                                                    "w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all",
                                                    selectedTopic && client.phone
                                                        ? "bg-blue-500 hover:bg-blue-600"
                                                        : "bg-zinc-600 cursor-not-allowed opacity-50"
                                                )}
                                            >
                                                <PhoneForwarded className="h-7 w-7 text-white" />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <button className="w-14 h-14 rounded-full bg-zinc-700 hover:bg-zinc-600 flex items-center justify-center">
                                                <Mic className="h-6 w-6 text-white" />
                                            </button>
                                            <button
                                                onClick={handleEndCall}
                                                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg transition-all"
                                            >
                                                <PhoneOff className="h-7 w-7 text-white" />
                                            </button>
                                        </>
                                    )}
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

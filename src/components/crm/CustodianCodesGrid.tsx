
"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Copy, Check, User, Hash } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const CUSTODIAN_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; iconColor: string }> = {
    Pershing: {
        label: "IP Code",
        color: "text-amber-600 dark:text-amber-400",
        bg: "bg-amber-500/5",
        border: "border-amber-500/20",
        iconColor: "text-amber-500"
    },
    Schwab: {
        label: "Master Account",
        color: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-500/5",
        border: "border-blue-500/20",
        iconColor: "text-blue-500"
    },
    Fidelity: {
        label: "G-Number",
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-500/5",
        border: "border-emerald-500/20",
        iconColor: "text-emerald-500"
    },
    PMAS: {
        label: "IP Code",
        color: "text-purple-600 dark:text-purple-400",
        bg: "bg-purple-500/5",
        border: "border-purple-500/20",
        iconColor: "text-purple-500"
    },
    Goldman: {
        label: "Alpha ID",
        color: "text-rose-600 dark:text-rose-400",
        bg: "bg-rose-500/5",
        border: "border-rose-500/20",
        iconColor: "text-rose-500"
    },
};

interface CustodianCode {
    id: string;
    custodian: string;
    code_type: string;
    code_value: string;
    assigned_to: string | null;
}

export default function CustodianCodesGrid({ firmId, initialCustodians, staff = [] }: { firmId: string; initialCustodians: string[]; staff?: string[] }) {
    const [codes, setCodes] = useState<CustodianCode[]>([]);
    const [loading, setLoading] = useState(true);
    const [addingTo, setAddingTo] = useState<string | null>(null);
    const [newCode, setNewCode] = useState({ value: "", assignedTo: "" });
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Suggestion states
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [filteredStaff, setFilteredStaff] = useState<string[]>([]);
    const suggestionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (firmId) fetchCodes();
    }, [firmId]);

    // Handle clicking outside of suggestions
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchCodes = async () => {
        try {
            const { data, error } = await supabase
                .from("custodian_codes")
                .select("*")
                .eq("firm_id", firmId)
                .order("created_at", { ascending: true });

            if (error) {
                const setupErrors = ["PGRST116", "42P01", "PGRST204"];
                const isSetupError = setupErrors.includes(error.code) || error.message?.includes("relation") || error.message?.includes("not found");

                if (isSetupError) {
                    console.log("[Setup] Custodian codes table not initialized yet. Run the SQL migration to enable this feature.");
                    setCodes([]);
                } else {
                    console.error("[CustodianCodesGrid] Data fetch error:", error);
                }
            } else {
                setCodes(data || []);
            }
        } catch (e) {
            // Unexpected catch
        } finally {
            setLoading(false);
        }
    };

    const handleAddCode = async (custodian: string) => {
        if (!newCode.value) return toast.error("Please enter a code");

        const config = CUSTODIAN_CONFIG[custodian] || { label: "Code" };

        try {
            const { data, error } = await supabase
                .from("custodian_codes")
                .insert([{
                    firm_id: firmId,
                    custodian: custodian,
                    code_type: config.label,
                    code_value: newCode.value.toUpperCase(),
                    assigned_to: newCode.assignedTo.startsWith("@") ? newCode.assignedTo.substring(1) : newCode.assignedTo || null
                }])
                .select()
                .single();

            if (error) throw error;

            setCodes([...codes, data]);
            setNewCode({ value: "", assignedTo: "" });
            setAddingTo(null);
            toast.success("Code added successfully");
        } catch (e: any) {
            toast.error(e.message || "Failed to add code");
        }
    };

    const handleDeleteCode = async (id: string) => {
        try {
            const { error } = await supabase.from("custodian_codes").delete().eq("id", id);
            if (error) throw error;
            setCodes(codes.filter(c => c.id !== id));
            toast.success("Code removed");
        } catch (e) {
            toast.error("Failed to remove code");
        }
    };

    const copyToClipboard = (id: string, value: string) => {
        navigator.clipboard.writeText(value);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
        toast.success("Copied to clipboard");
    };

    const handleAssignedToChange = (val: string) => {
        setNewCode({ ...newCode, assignedTo: val });

        if (val.includes("@")) {
            const parts = val.split("@");
            const query = parts[parts.length - 1].toLowerCase();
            const allOptions = ["Team", ...staff];
            const filtered = allOptions.filter(s => s.toLowerCase().includes(query));
            setFilteredStaff(filtered);
            setShowSuggestions(filtered.length > 0);
        } else {
            setShowSuggestions(false);
        }
    };

    const selectStaff = (name: string) => {
        const parts = newCode.assignedTo.split("@");
        parts[parts.length - 1] = name;
        setNewCode({ ...newCode, assignedTo: parts.join("") });
        setShowSuggestions(false);
    };

    if (!initialCustodians?.length) return null;

    return (
        <div className="space-y-6 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {initialCustodians.map((custodian) => {
                    const config = CUSTODIAN_CONFIG[custodian] || {
                        label: "Code",
                        color: "text-muted-foreground",
                        bg: "bg-muted/5",
                        border: "border-border/10",
                        iconColor: "text-muted-foreground"
                    };
                    const custodianCodes = codes.filter(c => c.custodian === custodian);

                    return (
                        <Card key={custodian} className="relative overflow-hidden border-none bg-zinc-800/40 backdrop-blur-sm transition-all hover:bg-zinc-800/60 shadow-sm rounded-2xl">

                            <CardHeader className="pb-2 pt-4 flex flex-row items-center justify-between space-y-0">
                                <CardTitle className="text-lg font-bold text-white/90">{custodian}</CardTitle>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 rounded-full hover:bg-white/10 text-white/70 hover:text-white"
                                    onClick={() => setAddingTo(addingTo === custodian ? null : custodian)}
                                >
                                    <Plus className={cn("h-4 w-4 transition-transform", addingTo === custodian && "rotate-45")} />
                                </Button>
                            </CardHeader>
                            <div className="mx-6 border-b border-white/5" />

                            <CardContent className="space-y-3">
                                <AnimatePresence mode="popLayout">
                                    {custodianCodes.length === 0 && !addingTo && (
                                        <motion.p
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="text-xs text-muted-foreground italic py-2"
                                        >
                                            No {config.label}s configured for {custodian}.
                                        </motion.p>
                                    )}

                                    {custodianCodes.map((code) => (
                                        <motion.div
                                            layout
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            key={code.id}
                                            className="group relative flex flex-col gap-1 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all border-none"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-widest text-white/40">
                                                    {code.code_type}
                                                </span>
                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-6 w-6 p-0 hover:text-emerald-500"
                                                        onClick={() => copyToClipboard(code.id, code.code_value)}
                                                    >
                                                        {copiedId === code.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-6 w-6 p-0 hover:text-rose-500"
                                                        onClick={() => handleDeleteCode(code.id)}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <span className="text-lg font-mono font-bold tracking-tight text-white">
                                                    {code.code_value}
                                                </span>
                                                {code.assigned_to && (
                                                    <div className={cn(
                                                        "flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider shrink-0",
                                                        code.assigned_to === "Team"
                                                            ? "bg-blue-600/20 text-blue-400 border-blue-500/30"
                                                            : "bg-emerald-600/20 text-emerald-400 border-emerald-500/30"
                                                    )}>
                                                        <span className="truncate max-w-[180px]">
                                                            {code.assigned_to}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    ))}

                                    {addingTo === custodian && (
                                        <motion.div
                                            layout
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="space-y-3 pt-2"
                                        >
                                            <div className="grid grid-cols-1 gap-2 relative">
                                                <Input
                                                    placeholder={`${config.label} Value`}
                                                    value={newCode.value}
                                                    onChange={(e) => setNewCode({ ...newCode, value: e.target.value.toUpperCase() })}
                                                    className="h-9 text-sm rounded-lg bg-white/5 border-none focus-visible:ring-1 focus-visible:ring-white/20 text-white uppercase"
                                                    autoFocus
                                                />
                                                <div className="relative">
                                                    <Input
                                                        placeholder="Assigned To (type @)"
                                                        value={newCode.assignedTo}
                                                        onChange={(e) => handleAssignedToChange(e.target.value)}
                                                        className="h-9 text-sm rounded-lg bg-white/5 border-none focus-visible:ring-1 focus-visible:ring-white/20 text-white"
                                                    />
                                                    {showSuggestions && (
                                                        <div
                                                            ref={suggestionRef}
                                                            className="absolute bottom-full left-0 w-full mb-1 bg-zinc-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-200"
                                                        >
                                                            <div className="py-1 max-h-40 overflow-y-auto scrollbar-hide">
                                                                {filteredStaff.map((name) => (
                                                                    <button
                                                                        key={name}
                                                                        onClick={() => selectStaff(name)}
                                                                        className="w-full px-4 py-2 text-left text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2"
                                                                    >
                                                                        <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px]">
                                                                            {name.charAt(0)}
                                                                        </div>
                                                                        {name}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button
                                                    className="flex-1 h-8 rounded-lg text-xs font-bold bg-white text-black hover:bg-white/90"
                                                    onClick={() => handleAddCode(custodian)}
                                                >
                                                    Confirm
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    className="h-8 rounded-lg text-xs text-white/50 hover:text-white hover:bg-white/5"
                                                    onClick={() => setAddingTo(null)}
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}

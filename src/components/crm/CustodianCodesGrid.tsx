
"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Copy, Check, User, Hash, MoreVertical, Pencil, X, ChevronDown, ChevronUp, Maximize2, Minimize2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
        label: "Masters",
        color: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-500/5",
        border: "border-blue-500/20",
        iconColor: "text-blue-500"
    },
    Fidelity: {
        label: "Gnumber",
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
        label: "IP Code",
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

const TAG_COLOR_SCHEMES = [
    { bg: "bg-emerald-600/20", text: "text-emerald-400", border: "border-emerald-500/30" },
    { bg: "bg-purple-600/20", text: "text-purple-400", border: "border-purple-500/30" },
    { bg: "bg-amber-600/20", text: "text-amber-400", border: "border-amber-500/30" },
    { bg: "bg-rose-600/20", text: "text-rose-400", border: "border-rose-500/30" },
    { bg: "bg-indigo-600/20", text: "text-indigo-400", border: "border-indigo-500/30" },
    { bg: "bg-cyan-600/20", text: "text-cyan-400", border: "border-cyan-500/30" },
    { bg: "bg-orange-600/20", text: "text-orange-400", border: "border-orange-500/30" },
];

const getTagColor = (name: string) => {
    if (name === "Team") return { bg: "bg-blue-600/20", text: "text-blue-400", border: "border-blue-500/30" };
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % TAG_COLOR_SCHEMES.length;
    return TAG_COLOR_SCHEMES[index];
};

export default function CustodianCodesGrid({ firmId, initialCustodians, staff = [] }: { firmId: string; initialCustodians: string[]; staff?: string[] }) {
    const [codes, setCodes] = useState<CustodianCode[]>([]);
    const [loading, setLoading] = useState(true);
    const [addingTo, setAddingTo] = useState<string | null>(null);
    const [newCode, setNewCode] = useState({ value: "", assignedTo: "" });
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [editingCustodian, setEditingCustodian] = useState<string | null>(null);
    const [filterBy, setFilterBy] = useState<string | null>(null);
    const [sortBy, setSortBy] = useState<{ field: 'code' | 'access' | null; direction: 'asc' | 'desc' }>({ field: null, direction: 'asc' });
    const [collapsedCustodians, setCollapsedCustodians] = useState<Set<string>>(new Set(initialCustodians));

    const [showSuggestions, setShowSuggestions] = useState(false);
    const [filteredStaff, setFilteredStaff] = useState<string[]>([]);
    const suggestionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (firmId) fetchCodes();
    }, [firmId]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSort = (field: 'code' | 'access') => {
        setSortBy(prev => {
            if (prev.field === field) {
                // Toggle: asc -> desc -> null
                if (prev.direction === 'asc') return { field, direction: 'desc' };
                return { field: null, direction: 'asc' };
            }
            return { field, direction: 'asc' };
        });
    };

    const toggleCollapse = (custodian: string) => {
        setCollapsedCustodians(prev => {
            const next = new Set(prev);
            if (next.has(custodian)) {
                next.delete(custodian);
            } else {
                next.add(custodian);
            }
            return next;
        });
    };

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
                    console.log("[Setup] Custodian codes table not initialized yet.");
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
                    assigned_to: newCode.assignedTo.replace(/@/g, '') || null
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
        parts.pop();
        const prefix = parts.join("@");
        const separator = prefix.trim().endsWith(",") || prefix.trim() === "" ? "" : ", ";
        setNewCode({ ...newCode, assignedTo: prefix + separator + name + ", " });
        setShowSuggestions(false);
    };

    if (!initialCustodians?.length) return null;

    return (
        <div className="space-y-6 pt-4 pb-20">
            <div className="flex flex-wrap justify-center gap-6">
                {initialCustodians.map((custodian) => {
                    const config = CUSTODIAN_CONFIG[custodian] || {
                        label: "Code",
                        color: "text-muted-foreground",
                        bg: "bg-muted/5",
                        border: "border-border/10",
                        iconColor: "text-muted-foreground"
                    };

                    const displayName = custodian === 'PMAS' ? 'PAS' : custodian === 'Goldman' ? 'Goldman Sachs' : custodian;

                    const custodianCodes = codes.filter(c => {
                        const matchesCustodian = c.custodian === custodian;
                        if (!matchesCustodian) return false;
                        if (!filterBy) return true;
                        return c.assigned_to?.split(",").map(s => s.trim()).includes(filterBy);
                    }).sort((a, b) => {
                        if (!sortBy.field) return 0;

                        if (sortBy.field === 'code') {
                            const comparison = a.code_value.localeCompare(b.code_value);
                            return sortBy.direction === 'asc' ? comparison : -comparison;
                        } else {
                            const aNames = a.assigned_to || '';
                            const bNames = b.assigned_to || '';
                            const comparison = aNames.localeCompare(bNames);
                            return sortBy.direction === 'asc' ? comparison : -comparison;
                        }
                    });

                    const isCollapsed = collapsedCustodians.has(custodian);
                    const displayedCodes = isCollapsed ? [] : custodianCodes;

                    return (
                        <Card key={custodian} className="relative overflow-visible border-none bg-zinc-800/40 backdrop-blur-sm transition-all hover:bg-zinc-800/60 shadow-sm rounded-2xl w-full md:w-[calc(50%-20px)] lg:w-[calc(33.333%-24px)] min-w-[420px]">

                            <CardContent className="space-y-1 min-h-[100px] p-6 pt-4">
                                <AnimatePresence mode="popLayout">
                                    {!addingTo && (
                                        <div key="table-header" className="flex items-center justify-between px-4 pb-2 border-b border-white/10 mb-3 -mx-6">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleSort('code')}
                                                    className="text-sm font-bold uppercase tracking-widest text-muted-foreground hover:text-white transition-colors cursor-pointer"
                                                >
                                                    {displayName} {sortBy.field === 'code' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                                                </button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-6 w-6 p-0 hover:bg-white/10 text-muted-foreground/50 hover:text-white transition-colors"
                                                    onClick={() => toggleCollapse(custodian)}
                                                >
                                                    {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleSort('access')}
                                                    className="flex flex-col items-end cursor-pointer hover:text-white transition-colors"
                                                >
                                                    <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground text-right">
                                                        Access {sortBy.field === 'access' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                                                    </span>
                                                    {filterBy && (
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500/40">Filtered</span>
                                                    )}
                                                </button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-6 w-6 p-0 rounded-full hover:bg-white/10 text-white/50 hover:text-white"
                                                        >
                                                            <MoreVertical className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-32 bg-zinc-900 border-white/10 text-white rounded-xl">
                                                        <DropdownMenuItem
                                                            className="cursor-pointer hover:bg-white/5 focus:bg-white/5 gap-2"
                                                            onClick={() => setAddingTo(custodian)}
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                            <span>Add</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="cursor-pointer hover:bg-white/5 focus:bg-white/5 gap-2"
                                                            onClick={() => setEditingCustodian(editingCustodian === custodian ? null : custodian)}
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                            <span>{editingCustodian === custodian ? "Done" : "Edit"}</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="cursor-pointer hover:bg-white/5 focus:bg-white/5 gap-2"
                                                            onClick={() => {
                                                                const allCodesStr = custodianCodes.map(c => c.code_value).join("; ") + (custodianCodes.length > 0 ? ";" : "");
                                                                navigator.clipboard.writeText(allCodesStr);
                                                                toast.success(`Copied ${custodian} codes`);
                                                            }}
                                                        >
                                                            <Copy className="h-3.5 w-3.5" />
                                                            <span>Copy All</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-1">
                                        {custodianCodes.length === 0 && !addingTo && (
                                            <motion.div
                                                key="empty-state"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="py-6 flex flex-col items-center justify-center text-center space-y-2"
                                            >
                                                <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center">
                                                    <User className="h-4 w-4 text-white/20" />
                                                </div>
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 italic">
                                                    {filterBy ? "No records for this profile" : `No ${displayName} codes configured`}
                                                </p>
                                            </motion.div>
                                        )}
                                        {displayedCodes.map((code) => (
                                            <motion.div
                                                layout
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                key={code.id}
                                                className="group relative flex flex-col gap-1 py-2 transition-all"
                                            >
                                                <div className="flex items-center justify-between relative">
                                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                                                        {editingCustodian === custodian ? (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-6 w-6 p-0 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                                                                onClick={() => handleDeleteCode(code.id)}
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-6 w-6 p-0 hover:text-emerald-500 opacity-0 group-hover:opacity-100 transition-all focus:opacity-100"
                                                                onClick={() => copyToClipboard(code.id, code.code_value)}
                                                            >
                                                                {copiedId === code.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between gap-4 mt-1">
                                                    <span className="text-lg font-mono font-bold tracking-tight text-white shrink-0">
                                                        {code.code_value}
                                                    </span>
                                                    {code.assigned_to && (
                                                        <div className="flex flex-wrap justify-end gap-1.5 min-w-0">
                                                            {code.assigned_to.split(",").map((name) => {
                                                                const cleanName = name.trim();
                                                                if (!cleanName) return null;
                                                                const colors = getTagColor(cleanName);
                                                                return (
                                                                    <button
                                                                        key={cleanName}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            setFilterBy(filterBy === cleanName ? null : cleanName);
                                                                        }}
                                                                        className={cn(
                                                                            "flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider shrink-0 transition-all hover:scale-105 active:scale-95 cursor-pointer",
                                                                            colors.bg, colors.text, colors.border
                                                                        )}
                                                                    >
                                                                        <span className="truncate max-w-[120px]">
                                                                            {cleanName}
                                                                        </span>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            </motion.div>
                                        ))}

                                        {isCollapsed && custodianCodes.length > 0 && (
                                            <motion.div
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="flex items-center justify-center py-2"
                                            >
                                                <button
                                                    onClick={() => toggleCollapse(custodian)}
                                                    className="text-[10px] font-bold uppercase tracking-widest text-white/30 hover:text-emerald-400 transition-colors flex items-center gap-3 w-full justify-center group"
                                                >
                                                    <span className="h-px w-12 bg-white/10 group-hover:bg-emerald-500/30 transition-colors" />
                                                    {custodianCodes.length} Codes Hidden
                                                    <span className="h-px w-12 bg-white/10 group-hover:bg-emerald-500/30 transition-colors" />
                                                </button>
                                            </motion.div>
                                        )}

                                        {addingTo === custodian && (
                                            <motion.div
                                                key="adding-form"
                                                layout
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: "auto" }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="space-y-3 pt-2"
                                            >
                                                <div className="grid grid-cols-1 gap-2 relative">
                                                    <input
                                                        placeholder={`${config.label} Value`}
                                                        value={newCode.value}
                                                        onChange={(e) => {
                                                            let val = e.target.value.toUpperCase();
                                                            if (custodian === 'Schwab') {
                                                                const isDelete = val.length < newCode.value.length;
                                                                const raw = val.replace(/[^0-9]/g, '');
                                                                if (raw.length > 4) {
                                                                    val = raw.slice(0, 4) + '-' + raw.slice(4, 8);
                                                                } else if (raw.length === 4 && !isDelete) {
                                                                    val = raw + '-';
                                                                } else {
                                                                    val = raw;
                                                                }
                                                            }
                                                            setNewCode({ ...newCode, value: val });
                                                        }}
                                                        className="h-9 text-sm rounded-lg bg-white/5 border-none focus-visible:ring-1 focus-visible:ring-white/20 text-white uppercase px-3"
                                                        autoFocus
                                                    />
                                                    <div className="relative">
                                                        <input
                                                            placeholder="Assigned To (type @)"
                                                            value={newCode.assignedTo}
                                                            onChange={(e) => handleAssignedToChange(e.target.value)}
                                                            className="h-9 text-sm rounded-lg bg-white/5 border-none focus-visible:ring-1 focus-visible:ring-white/20 text-white px-3 w-full"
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
                                                <div className="flex gap-2 justify-center">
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
                                    </div>
                                </AnimatePresence>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div >
    );
}

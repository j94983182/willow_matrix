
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
    { bg: "bg-emerald-600/10 dark:bg-emerald-600/20", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-500/20 dark:border-emerald-500/30" },
    { bg: "bg-purple-600/10 dark:bg-purple-600/20", text: "text-purple-700 dark:text-purple-400", border: "border-purple-500/20 dark:border-purple-500/30" },
    { bg: "bg-amber-600/10 dark:bg-amber-600/20", text: "text-amber-700 dark:text-amber-400", border: "border-amber-500/20 dark:border-amber-500/30" },
    { bg: "bg-rose-600/10 dark:bg-rose-600/20", text: "text-rose-700 dark:text-rose-400", border: "border-rose-500/20 dark:border-rose-500/30" },
    { bg: "bg-indigo-600/10 dark:bg-indigo-600/20", text: "text-indigo-700 dark:text-indigo-400", border: "border-indigo-500/20 dark:border-indigo-500/30" },
    { bg: "bg-cyan-600/10 dark:bg-cyan-600/20", text: "text-cyan-700 dark:text-cyan-400", border: "border-cyan-500/20 dark:border-cyan-500/30" },
    { bg: "bg-orange-600/10 dark:bg-orange-600/20", text: "text-orange-700 dark:text-orange-400", border: "border-orange-500/20 dark:border-orange-500/30" },
];

const getTagColor = (name: string) => {
    if (name === "Team") return { bg: "bg-blue-600/10 dark:bg-blue-600/20", text: "text-blue-700 dark:text-blue-400", border: "border-blue-500/20 dark:border-blue-500/30" };
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % TAG_COLOR_SCHEMES.length;
    return TAG_COLOR_SCHEMES[index];
};

export default function CustodianCodesGrid({ firmId, initialCustodians, staff = [], refreshTrigger = 0 }: { firmId: string; initialCustodians: string[]; staff?: string[]; refreshTrigger?: number }) {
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
    }, [firmId, refreshTrigger]);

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
                        <Card key={custodian} className="relative overflow-visible border border-border bg-card shadow-sm rounded-2xl w-full md:w-[calc(50%-20px)] lg:w-[calc(33.333%-24px)] min-w-[420px]">

                            <CardContent className="p-0 min-h-[100px]">
                                <AnimatePresence mode="popLayout">
                                    {!addingTo && (
                                        <div key="table-header" className="flex items-center justify-between px-6 py-3 border-b border-border/10 dark:border-white/5">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleSort('code')}
                                                    className="text-[14px] font-bold uppercase tracking-widest text-white hover:text-white/80 transition-colors cursor-pointer"
                                                >
                                                    {displayName} {sortBy.field === 'code' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                                                </button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-6 w-6 p-0 hover:bg-accent text-muted-foreground/50 hover:text-foreground transition-colors"
                                                    onClick={() => toggleCollapse(custodian)}
                                                >
                                                    {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleSort('access')}
                                                    className="flex flex-col items-end cursor-pointer hover:text-foreground transition-colors"
                                                >
                                                    <span className="text-[14px] font-bold uppercase tracking-widest text-white text-right">
                                                        Access {sortBy.field === 'access' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                                                    </span>
                                                    {filterBy && (
                                                        <span className="text-[14px] font-black uppercase tracking-widest text-emerald-500/40">Filtered</span>
                                                    )}
                                                </button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-6 w-6 p-0 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground"
                                                        >
                                                            <MoreVertical className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-32 bg-popover border border-border text-popover-foreground rounded-xl">
                                                        <DropdownMenuItem
                                                            className="cursor-pointer hover:bg-accent focus:bg-accent gap-2"
                                                            onClick={() => setAddingTo(custodian)}
                                                        >
                                                            <Plus className="h-3.5 w-3.5 text-emerald-500" />
                                                            <span>Add</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="cursor-pointer hover:bg-accent focus:bg-accent gap-2"
                                                            onClick={() => setEditingCustodian(editingCustodian === custodian ? null : custodian)}
                                                        >
                                                            <Pencil className="h-3.5 w-3.5 text-amber-500" />
                                                            <span>{editingCustodian === custodian ? "Done" : "Edit"}</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="cursor-pointer hover:bg-accent focus:bg-accent gap-2"
                                                            onClick={() => {
                                                                const allCodesStr = custodianCodes.map(c => c.code_value).join("; ") + (custodianCodes.length > 0 ? ";" : "");
                                                                navigator.clipboard.writeText(allCodesStr);
                                                                toast.success(`Copied ${custodian} codes`);
                                                            }}
                                                        >
                                                            <Copy className="h-3.5 w-3.5 text-blue-500" />
                                                            <span>Copy All</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-0 divide-y divide-border/50">
                                        {custodianCodes.length === 0 && !addingTo && (
                                            <motion.div
                                                key="empty-state"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="py-8 flex flex-col items-center justify-center text-center space-y-2 bg-muted/5"
                                            >
                                                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                                                    <User className="h-4 w-4 text-muted-foreground/40" />
                                                </div>
                                                <p className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground/40 italic">
                                                    {filterBy ? "No records for this profile" : `No ${displayName} codes configured`}
                                                </p>
                                            </motion.div>
                                        )}
                                        {displayedCodes.map((code, index) => (
                                            <motion.div
                                                layout
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                key={code.id}
                                                className={cn(
                                                    "group relative flex flex-col gap-1 py-3 px-6 transition-colors hover:bg-accent/50",
                                                    index % 2 === 0 ? "bg-transparent" : "bg-muted/5"
                                                )}
                                            >
                                                <div className="flex items-center justify-between gap-4 text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                                                    <span className="shrink-0 font-sans">
                                                        {code.code_value}
                                                    </span>

                                                    <div className="flex items-center gap-4 min-w-0 flex-1 justify-end ml-auto">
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
                                                                                "flex items-center gap-1 px-2 py-0.5 rounded text-[14px] font-semibold uppercase tracking-wider shrink-0 transition-opacity hover:opacity-80 cursor-pointer",
                                                                                colors.bg, colors.text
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

                                                        {editingCustodian === custodian && (
                                                            <div className="flex items-center justify-end w-6">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-6 w-6 p-0 hover:text-rose-500 hover:bg-rose-500/10"
                                                                    onClick={() => handleDeleteCode(code.id)}
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}

                                        {isCollapsed && custodianCodes.length > 0 && (
                                            <motion.div
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="flex items-center justify-center py-3 bg-muted/5"
                                            >
                                                <button
                                                    onClick={() => toggleCollapse(custodian)}
                                                    className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground/50 hover:text-emerald-500 transition-colors flex items-center gap-3 w-full justify-center group"
                                                >
                                                    View {custodianCodes.length} Codes
                                                    <ChevronDown className="h-3 w-3 group-hover:translate-y-0.5 transition-transform" />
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
                                                        className="h-9 text-[14px] rounded-lg bg-muted border-none focus-visible:ring-1 focus-visible:ring-border text-foreground uppercase px-3"
                                                        autoFocus
                                                    />
                                                    <div className="relative">
                                                        <input
                                                            placeholder="Assigned To (type @)"
                                                            value={newCode.assignedTo}
                                                            onChange={(e) => handleAssignedToChange(e.target.value)}
                                                            className="h-9 text-[14px] rounded-lg bg-muted border-none focus-visible:ring-1 focus-visible:ring-border text-foreground px-3 w-full"
                                                        />
                                                        {showSuggestions && (
                                                            <div
                                                                ref={suggestionRef}
                                                                className="absolute bottom-full left-0 w-full mb-1 bg-popover border border-border rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-200"
                                                            >
                                                                <div className="py-1 max-h-40 overflow-y-auto scrollbar-hide">
                                                                    {filteredStaff.map((name) => (
                                                                        <button
                                                                            key={name}
                                                                            onClick={() => selectStaff(name)}
                                                                            className="w-full px-4 py-2 text-left text-[14px] font-semibold text-muted-foreground hover:bg-accent hover:text-foreground transition-colors flex items-center gap-2"
                                                                        >
                                                                            <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[14px]">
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
                                                        className="flex-1 h-8 rounded-lg text-[14px] font-bold bg-primary text-primary-foreground hover:bg-primary/90"
                                                        onClick={() => handleAddCode(custodian)}
                                                    >
                                                        Confirm
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        className="h-8 rounded-lg text-[14px] text-muted-foreground hover:bg-accent"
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

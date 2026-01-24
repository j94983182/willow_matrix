import { useState, useEffect, useRef } from "react";
import { Team } from "@/types/ticket";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { X, Search, Loader2, Users, Building2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface TeamSelectorProps {
    value?: Team;
    onChange: (value: Team) => void;
    exclude?: Team[];
    className?: string;
}

const STATIC_TEAMS: Team[] = [
    "Advisor Services",
    "Compliance",
    "Principal Review Desk",
    "Direct Business",
    "Alternative Investments",
    "Asset Movement",
];

export function TeamSelector({ value, onChange, exclude = [], className }: TeamSelectorProps) {
    const [inputValue, setInputValue] = useState(value === "Unassigned" ? "" : value || "");
    const [suggestions, setSuggestions] = useState<{ label: string; type: 'team' | 'firm' }[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    // Sync internal state with external value prop
    useEffect(() => {
        if (value && value !== "Unassigned") {
            setInputValue(value);
        } else {
            setInputValue("");
        }
    }, [value]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchFirms = async (query: string) => {
        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('partner_firms')
                .select('name')
                .ilike('name', `%${query}%`)
                .limit(5);

            if (error) throw error;
            return (data || []).map(f => ({ label: f.name, type: 'firm' as const }));
        } catch (error) {
            console.error("Error searching firms:", error);
            return [];
        } finally {
            setIsLoading(false);
        }
    };

    const updateSuggestions = async (input: string) => {
        let results: { label: string; type: 'team' | 'firm' }[] = [];

        // 1. Handle "@" for firms
        if (input.startsWith("@")) {
            const firmQuery = input.slice(1);
            if (firmQuery.trim() === "") {
                // optionally show recent firms or all? avoiding for now to keep clean
                // just showing nothing or maybe a hint?
            } else {
                const firms = await fetchFirms(firmQuery);
                results = firms;
            }
        }
        // 2. Handle normal text filtering for Internal Teams
        else {
            const filteredStatic = STATIC_TEAMS
                .filter(t => !exclude.includes(t))
                .filter(t => t.toLowerCase().includes(input.toLowerCase()))
                .map(t => ({ label: t, type: 'team' as const }));

            results = filteredStatic;
        }

        setSuggestions(results);
        setIsOpen(true);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInputValue(val);

        if (val === "") {
            onChange("Unassigned");
            setSuggestions(STATIC_TEAMS.map(t => ({ label: t, type: 'team' })));
            setIsOpen(true);
        } else {
            updateSuggestions(val);
        }
    };

    const handleFocus = () => {
        if (!inputValue) {
            setSuggestions(STATIC_TEAMS.map(t => ({ label: t, type: 'team' })));
            setIsOpen(true);
        } else {
            updateSuggestions(inputValue);
        }
    };

    const handleSelect = (item: { label: string; type: 'team' | 'firm' }) => {
        onChange(item.label as Team);
        setInputValue(item.label);
        setIsOpen(false);
    };

    const clearSelection = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange("Unassigned");
        setInputValue("");
        setSuggestions([]);
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={wrapperRef}>
            <div className="relative">
                <Input
                    value={inputValue}
                    onChange={handleInputChange}
                    onFocus={handleFocus}
                    placeholder="Select team or type @ for firms..."
                    className={cn("pr-10", className)}
                />

                {isLoading ? (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                ) : inputValue ? (
                    <div
                        role="button"
                        tabIndex={0}
                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground p-0.5 hover:bg-muted/50 rounded-full transition-colors"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={clearSelection}
                    >
                        <X className="h-4 w-4" />
                    </div>
                ) : (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                        <Search className="h-4 w-4 opacity-50" />
                    </div>
                )}
            </div>

            {isOpen && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-popover text-popover-foreground rounded-md border shadow-md overflow-hidden animate-in fade-in-0 zoom-in-95">
                    <div className="p-1 max-h-60 overflow-y-auto">
                        {suggestions.map((item, index) => (
                            <div
                                key={`${item.type}-${index}`}
                                className="flex items-center gap-2 px-3 py-2 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground cursor-pointer select-none"
                                onClick={() => handleSelect(item)}
                            >
                                {item.type === 'team' ? (
                                    <Users className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                    <Building2 className="h-4 w-4 text-blue-500" />
                                )}
                                <span className={cn("font-medium", item.type === 'firm' && "text-blue-600 dark:text-blue-400")}>
                                    {item.label}
                                </span>
                                {item.type === 'firm' && <span className="text-xs text-muted-foreground ml-auto">Partner Firm</span>}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

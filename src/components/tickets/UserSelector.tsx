import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { X, Search, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface UserSelectorProps {
    value?: string;
    onChange: (value: string) => void;
    className?: string;
}

interface StaffMember {
    id: string;
    name: string;
    role: string;
    firm_id: string;
}

export function UserSelector({ value, onChange, className }: UserSelectorProps) {
    const [inputValue, setInputValue] = useState(value || "");
    const [suggestions, setSuggestions] = useState<StaffMember[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setInputValue(value || "");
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

    const handleSearch = async (query: string) => {
        const searchTerm = query.startsWith("@") ? query.slice(1) : query;

        if (!searchTerm.trim()) {
            setSuggestions([]);
            return;
        }

        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('firm_staff')
                .select('id, name, role, firm_id')
                .ilike('name', `%${searchTerm}%`)
                .limit(5);

            if (error) throw error;
            setSuggestions(data || []);
            setIsOpen(true);
        } catch (error) {
            console.error("Error searching staff:", error);
            setSuggestions([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInputValue(val);

        if (val.includes("@") || val.length > 0) {
            handleSearch(val);
        } else {
            setSuggestions([]);
            setIsOpen(false);
        }

        // If user clears input, clear selection
        if (val === "") {
            onChange("");
        }
    };

    const handleSelect = (member: StaffMember) => {
        onChange(member.name);
        setInputValue(member.name);
        setIsOpen(false);
    };

    const clearSelection = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange("");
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
                    placeholder="Type @ to search..."
                    className={cn("pr-10", className)}
                    onFocus={() => inputValue && handleSearch(inputValue)}
                />

                {isLoading ? (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                ) : inputValue ? (
                    <div
                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground p-1 hover:bg-muted/50 rounded-full transition-colors"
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
                    <div className="p-1">
                        {suggestions.map((member) => (
                            <div
                                key={member.id}
                                className="flex flex-col px-3 py-2 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground cursor-pointer select-none"
                                onClick={() => handleSelect(member)}
                            >
                                <span className="font-medium">{member.name}</span>
                                <span className="text-xs text-muted-foreground">{member.role}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TeamSelector } from "./TeamSelector";
import { Team, Ticket } from "@/types/ticket";
import { ArrowRightLeft, User } from "lucide-react";

const USERS = [
    { id: "u1", name: "Sarah Advisor" },
    { id: "u2", name: "Mike Advisor" },
    { id: "u3", name: "Tom User" },
    { id: "u4", name: "Bob Manager" },
    { id: "u5", name: "Alice Advisor" }
];

interface TransferTicketModalProps {
    ticket: Ticket;
    isOpen: boolean;
    onClose: () => void;
    onTransfer: (ticketId: string, toTeam: Team, reason: string) => void;
    initialMode?: 'team' | 'user' | null;
}

export function TransferTicketModal({ ticket, isOpen, onClose, onTransfer, initialMode }: TransferTicketModalProps) {
    const [mode, setMode] = useState<'team' | 'user' | null>(null);
    const [selectedTeam, setSelectedTeam] = useState<Team | undefined>(undefined);
    const [selectedUser, setSelectedUser] = useState<string>("");
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (isOpen && initialMode) {
            setMode(initialMode);
        }
    }, [isOpen, initialMode]);

    const handleTransfer = () => {
        if (mode === 'team' && selectedTeam) {
            const id = ticket.id;
            const team = selectedTeam;
            const r = reason;
            handleClose();
            setTimeout(() => onTransfer(id, team, r), 50);
        } else if (mode === 'user' && selectedUser) {
            const id = ticket.id;
            const user = selectedUser;
            const r = reason;
            handleClose();
            setTimeout(() => onTransfer(id, user as unknown as Team, r), 50);
        }
    };

    const handleClose = () => {
        onClose();
        // Reset state
        setTimeout(() => {
            setSelectedTeam(undefined);
            setSelectedUser("");
            setReason("");
            setMode(null);
        }, 300);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-foreground">
                        <ArrowRightLeft className="h-5 w-5" />
                        Reassign Ticket
                    </DialogTitle>
                    <DialogDescription>
                    </DialogDescription>
                </DialogHeader>

                {!mode ? (
                    <div className="grid grid-cols-2 gap-4 py-8">
                        <button
                            onClick={() => setMode('team')}
                            className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border border-dashed border-white/10 bg-white/5 hover:bg-white/10 hover:border-primary/50 transition-all group"
                        >
                            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <ArrowRightLeft className="h-6 w-6 text-primary" />
                            </div>
                            <span className="font-semibold text-foreground">Team</span>
                        </button>
                        <button
                            onClick={() => setMode('user')}
                            className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border border-dashed border-white/10 bg-white/5 hover:bg-white/10 hover:border-primary/50 transition-all group"
                        >
                            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <User className="h-6 w-6 text-primary" />
                            </div>
                            <span className="font-semibold text-foreground">Individual</span>
                        </button>
                    </div>
                ) : (
                    <>
                        {mode === 'team' && (
                            <div className="grid gap-2">
                                <Label htmlFor="team" className="text-foreground font-medium">Select Destination Team</Label>
                                <TeamSelector
                                    value={selectedTeam}
                                    onChange={setSelectedTeam}
                                    exclude={[ticket.assignedTeam]}
                                />
                            </div>
                        )}

                        {mode === 'user' && (
                            <div className="grid gap-2">
                                <Label htmlFor="user" className="text-foreground font-medium">Select Individual</Label>
                                <Select value={selectedUser} onValueChange={setSelectedUser}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a user..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {USERS.map(user => (
                                            <SelectItem key={user.id} value={user.name}>
                                                <div className="flex items-center gap-2">
                                                    <User className="h-4 w-4 opacity-50" />
                                                    <span>{user.name}</span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="grid gap-4 py-2">
                            <div className="grid gap-2">
                                <div className="flex justify-between items-center">
                                    <Label htmlFor="reason" className="text-foreground font-medium">Note <span className="text-muted-foreground font-normal ml-1">(Optional)</span></Label>
                                </div>
                                <Textarea
                                    id="reason"
                                    placeholder="Add a note about this reassignment..."
                                    value={reason}
                                    maxLength={100}
                                    className="resize-none h-24"
                                    onChange={(e) => setReason(e.target.value)}
                                />
                                <div className="text-xs text-muted-foreground text-right relative -top-1">
                                    {reason.length}/100
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={handleClose}>Cancel</Button>
                            <Button
                                onClick={handleTransfer}
                                disabled={mode === 'team' ? !selectedTeam : !selectedUser}
                            >
                                Reassign Ticket
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

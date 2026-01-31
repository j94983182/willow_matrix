import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TeamSelector } from "./TeamSelector";
import { Team, Ticket } from "@/types/ticket";
import { Copy } from "lucide-react";

interface CloneTicketModalProps {
    ticket: Ticket;
    isOpen: boolean;
    onClose: () => void;
    onClone: (ticketId: string, toTeam: Team, note: string) => void;
}

export function CloneTicketModal({ ticket, isOpen, onClose, onClone }: CloneTicketModalProps) {
    const [selectedTeam, setSelectedTeam] = useState<Team | undefined>(undefined);
    const [note, setNote] = useState("");

    const handleClone = () => {
        if (!selectedTeam) return;
        const id = ticket.id;
        const team = selectedTeam;
        const n = note;
        handleClose();
        setTimeout(() => onClone(id, team, n), 50);
    };

    const handleClose = () => {
        onClose();
        setTimeout(() => {
            setSelectedTeam(undefined);
            setNote("");
        }, 300);
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-foreground">
                        <Copy className="h-5 w-5 text-emerald-500" />
                        Clone Ticket
                    </DialogTitle>
                    <DialogDescription>
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-2">
                    <Label className="text-foreground font-medium">Select Destination Team</Label>
                    <TeamSelector
                        value={selectedTeam}
                        onChange={setSelectedTeam}
                    />
                </div>

                <div className="grid gap-2 py-2">
                    <div className="flex justify-between items-center">
                        <Label className="text-foreground font-medium">Note <span className="text-red-500">*</span></Label>
                    </div>
                    <Textarea
                        placeholder="Add a note about why this ticket is being cloned..."
                        value={note}
                        maxLength={100}
                        className="resize-none h-24"
                        onChange={(e) => setNote(e.target.value)}
                    />
                    <div className="text-xs text-muted-foreground text-right relative -top-1">
                        {note.length}/100
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={handleClose}>Cancel</Button>
                    <Button onClick={handleClone} disabled={!selectedTeam}>
                        Clone Ticket
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

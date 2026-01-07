import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle } from "lucide-react";

interface CreateTicketModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (ticketData: { title: string; clientName: string; accountNumber: string; priority: "Low" | "Medium" | "High"; description: string; attachments?: File[] }) => void;
}

export function CreateTicketModal({ isOpen, onClose, onCreate }: CreateTicketModalProps) {
    const [title, setTitle] = useState("");
    const [clientName, setClientName] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
    const [description, setDescription] = useState("");

    const handleCreate = () => {
        if (title.trim() && clientName.trim()) {
            onCreate({ title, clientName, accountNumber, priority, description });
            onClose();
            // Reset
            setTitle("");
            setClientName("");
            setAccountNumber("");
            setPriority("Medium");
            setDescription("");
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <PlusCircle className="h-5 w-5" />
                        Create New Ticket
                    </DialogTitle>
                    <DialogDescription>
                        Enter the details for the new operations ticket.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Subject</Label>
                        <Input
                            id="title"
                            placeholder="e.g. Wire Transfer Request"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="client">Client Name</Label>
                            <Input
                                id="client"
                                placeholder="e.g. John Doe"
                                value={clientName}
                                onChange={(e) => setClientName(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="accountNumber">Account Number</Label>
                            <Input
                                id="accountNumber"
                                placeholder="e.g. 12345678"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="priority">Priority</Label>
                        <Select value={priority} onValueChange={(v: "Low" | "Medium" | "High") => setPriority(v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Low">Low</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="High">High</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            placeholder="Detailed description of the request..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label>Attachments</Label>
                        <div className="border border-dashed rounded-md p-4 flex flex-col items-center justify-center text-sm text-muted-foreground hover:bg-muted/50 cursor-pointer">
                            <PlusCircle className="h-6 w-6 mb-2 text-muted-foreground/50" />
                            <span>Click to add screenshots or photos</span>
                            <Input type="file" className="hidden" multiple />
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleCreate} disabled={!title.trim() || !clientName.trim()}>
                        Create Ticket
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

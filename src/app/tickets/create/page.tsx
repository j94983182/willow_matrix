"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { TeamSelector } from "@/components/tickets/TeamSelector";
import { Team, Ticket } from "@/types/ticket";
import { useTicket } from "@/contexts/ticket-context";
import { useToast } from "@/hooks/use-toast";

export default function CreateTicketPage() {
    const [title, setTitle] = useState("");
    const [clientName, setClientName] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [household, setHousehold] = useState("");
    const [team, setTeam] = useState<Team>("Unassigned");
    const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
    const [description, setDescription] = useState("");
    const router = useRouter();
    const { addTicket } = useTicket();
    const { toast } = useToast();

    const handleCreate = () => {
        if (title.trim() && clientName.trim()) {
            console.log({ title, clientName, accountNumber, household, team, priority, description });

            const newTicket: Ticket = {
                id: `T-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
                title,
                clientName,
                accountNumber,
                household,
                status: "Open",
                assignedTeam: team,
                creator: "You",
                owner: "N/A", // Initially unassigned
                createdAt: new Date().toISOString(),
                description,
                priority,
                transferHistory: [],
                activityLog: [{
                    id: Math.random().toString(36).substr(2, 9),
                    author: "You",
                    message: "Created ticket",
                    timestamp: new Date().toISOString(),
                    type: "status_change"
                }]
            };

            addTicket(newTicket);

            toast({
                variant: "success",
                title: "Successfully Submitted!",
                description: "Your ticket has been routed to the selected team.",
            });

            // Do not redirect, just reset form
            // router.push("/tickets/home-office?created=true");

            // Reset
            setTitle("");
            setClientName("");
            setAccountNumber("");
            setHousehold("");
            setTeam("Unassigned");
            setPriority("Medium");
            setDescription("");
        }
    };

    return (
        <div className="container mx-auto py-10 max-w-2xl">
            <div className="mb-8">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <PlusCircle className="h-6 w-6" />
                    Create New Ticket
                </h1>
                <p className="text-muted-foreground mt-2">
                    Enter the details for the new operations ticket.
                </p>
            </div>

            <div className="grid gap-6">
                <div className="grid gap-2">
                    <Label>Team</Label>
                    <TeamSelector value={team} onChange={setTeam} />
                </div>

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
                    <Label htmlFor="household">Household</Label>
                    <Input
                        id="household"
                        placeholder="e.g. The Smith Family"
                        value={household}
                        onChange={(e) => setHousehold(e.target.value)}
                    />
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
                        className="min-h-[150px]"
                    />
                </div>

                <div className="grid gap-2">
                    <Label>Attachments</Label>
                    <div className="border border-dashed rounded-md p-6 flex flex-col items-center justify-center text-sm text-muted-foreground hover:bg-muted/50 cursor-pointer transition-colors">
                        <PlusCircle className="h-8 w-8 mb-2 text-muted-foreground/50" />
                        <span>Click to add screenshots or photos</span>
                        <Input type="file" className="hidden" multiple />
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button onClick={handleCreate} disabled={!title.trim() || !clientName.trim()} className="w-full sm:w-auto">
                        Create Ticket
                    </Button>
                </div>
            </div>
        </div>
    );
}

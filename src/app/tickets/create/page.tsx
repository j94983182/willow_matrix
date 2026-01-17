"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, PlusCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { TeamSelector } from "@/components/tickets/TeamSelector";
import { Team, Ticket } from "@/types/ticket";
import { useTicket } from "@/contexts/ticket-context";


export default function CreateTicketPage() {
    const [title, setTitle] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [clientName, setClientName] = useState("");

    const [team, setTeam] = useState<Team>("Unassigned");
    const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
    const [description, setDescription] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);

    const { addTicket } = useTicket();

    const router = useRouter();

    const handleCreate = () => {
        if (title.trim() && description.trim()) {
            const newTicket: Ticket = {
                id: `T-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
                title,
                clientName: clientName || "N/A",
                accountNumber,

                status: "Open",
                assignedTeam: team,
                creator: "You",
                owner: "N/A",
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

            setIsSuccess(true);
        }
    };

    const handleReset = () => {
        setTitle("");
        setAccountNumber("");
        setClientName("");

        setTeam("Unassigned");
        setPriority("Medium");
        setDescription("");
        setIsSuccess(false);
    };

    if (isSuccess) {
        return (
            <div className="container mx-auto py-10 mt-12 max-w-lg">
                <Card className="border-green-500/20 bg-green-500/5">
                    <CardContent className="pt-6 flex flex-col items-center text-center space-y-4">
                        <div className="h-16 w-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold">Ticket Submitted!</h2>
                            <p className="text-muted-foreground">
                                Your request has been successfully created and sent to the <strong>{team}</strong> team.
                            </p>
                        </div>
                        <div className="flex gap-4 w-full pt-4">
                            <Button variant="outline" className="flex-1" onClick={handleReset}>
                                Create Another
                            </Button>
                            <Button className="flex-1" onClick={() => router.push("/tickets/home-office")}>
                                View Tickets <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8 max-w-2xl space-y-8">


            <Card>
                <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight">Create Ticket</h1>
                    </div>


                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>Assigned Team</Label>
                            <TeamSelector value={team} onChange={setTeam} />
                        </div>
                        <div className="grid gap-2">
                            <Label>Priority</Label>
                            <Select value={priority} onValueChange={(v: "Low" | "Medium" | "High") => setPriority(v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Low">Low</SelectItem>
                                    <SelectItem value="Medium">Medium</SelectItem>
                                    <SelectItem value="High">High</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="title">Subject <span className="text-red-500">*</span></Label>
                        <Input
                            id="title"
                            placeholder="Ticket subject..."
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="accountNumber">Account Number</Label>
                            <Input
                                id="accountNumber"
                                placeholder="Optional"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="clientName">Client Name</Label>
                            <Input
                                id="clientName"
                                placeholder="Optional"
                                value={clientName}
                                onChange={(e) => setClientName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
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
                        <div className="border border-dashed rounded-md p-8 flex flex-col items-center justify-center text-sm text-muted-foreground hover:bg-muted/50 cursor-pointer transition-colors">
                            <PlusCircle className="h-8 w-8 mb-2 text-muted-foreground/50" />
                            <span>Click to add screenshots or documents</span>
                            <Input type="file" className="hidden" multiple />
                        </div>
                    </div>

                    <div className="flex justify-end pt-4">
                        <Button
                            onClick={handleCreate}
                            disabled={!title.trim() || !description.trim()}
                            className="w-full sm:w-auto min-w-[150px]"
                        >
                            Create Ticket
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

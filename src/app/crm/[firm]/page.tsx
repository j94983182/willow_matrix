"use client";

import { useParams } from "next/navigation";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { firmDetails } from "@/data/firms";
import { supabase } from "@/lib/supabase";
import { generateClients, getConsistentIndex } from "@/lib/dummy-generator";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import CustodianCodesGrid from "@/components/crm/CustodianCodesGrid";
import { ChevronDown, Loader2, Download, FileText, MoreVertical, Pencil, Plus, Check, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const tagColors: Record<string, string> = {
  Pershing: "bg-yellow-600/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
  Schwab: "bg-blue-600/20 text-blue-700 dark:text-blue-400 border-blue-500/30",
  Fidelity: "bg-green-600/20 text-green-700 dark:text-green-400 border-green-500/30",
  Goldman: "bg-red-600/20 text-red-700 dark:text-red-400 border-red-500/30",
  PAS: "bg-purple-600/20 text-purple-700 dark:text-purple-400 border-purple-500/30",
};

// Deterministic generators based on name to prevent re-render "flicker"
const getDeterministicPin = (name: string) => (1000 + (getConsistentIndex(name) % 8999)).toString();
const getDeterministicCrd = (name: string) => (1000000 + (getConsistentIndex(name) % 8999999)).toString();

function parseAddress(fullAddress: string) {
  if (!fullAddress) return { street: "", city: "", state: "", zip: "" };
  const parts = fullAddress.split(",");
  if (parts.length < 3) return { street: fullAddress, city: "", state: "", zip: "" };
  const [street, city, rest] = parts;
  const stateZip = rest ? rest.trim().split(" ") : ["", ""];
  const state = stateZip[0] || "";
  const zip = stateZip.slice(1).join(" ") || "";
  return { street: street.trim(), city: city.trim(), state, zip };
}

const flattenData = (member: any, firmName: string) => ({
  "Firm Name": firmName,
  "Name": member.name,
  "Role": member.role,
  "Email": member.email,
  "Phone": member.phone || "N/A",
  "CRD": member.crd,
  "PIN": member.pin,
  "Tickets": member.tickets || "0",
  "Calls": member.calls || "0"
});

export default function FirmProfile() {
  const { firm } = useParams();
  const decoded = decodeURIComponent(firm as string);
  const staticData = firmDetails[decoded as keyof typeof firmDetails];

  const [dbFirmData, setDbFirmData] = useState<any>(null);
  const [loading, setLoading] = useState(!staticData);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFirmModalOpen, setEditFirmModalOpen] = useState(false);

  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedMembers, setEditedMembers] = useState<any[]>([]);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", role: "Financial Advisor", pin: "", crd: "" });
  const [editFirmForm, setEditFirmForm] = useState({ name: "", phone: "", email: "", crd: "", address: "" });
  const [addForm, setAddForm] = useState({ name: "", email: "", phone: "", role: "Financial Advisor", pin: "", crd: "" });

  const data = useMemo(() => staticData || dbFirmData, [staticData, dbFirmData]);

  const firmDocsInputRef = useRef<HTMLInputElement>(null);
  const miscDocsInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      toast.success(`Successfully accessed: ${e.target.files[0].name}`);
    }
  };

  const handleFieldChange = (index: number, field: string, value: string) => {
    setEditedMembers(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSaveRow = async (index: number) => {
    // Here you would save this specific row to Supabase
    // For now, just remove it from the edited list
    setEditedMembers(prev => prev.filter((_, i) => i !== index));
    toast.success("Changes saved");

    // If this was the last row, exit edit mode
    if (editedMembers.length === 1) {
      setIsEditMode(false);
    }
  };

  const handleDeleteRow = async (index: number) => {
    setEditedMembers(prev => prev.filter((_, i) => i !== index));
    toast.success("Row deleted");
  };

  const teamMembers = useMemo(() => {
    if (!data) return [];
    const advisors = (data.advisors || []).map((a: any) => ({
      ...a, role: "Financial Advisor", isAdvisor: true,
      tickets: a.tickets || "5", calls: a.calls || "3",
      crd: a.crd || getDeterministicCrd(a.name + "advisor"),
      pin: a.pin || getDeterministicPin(a.name + "advisor")
    }));
    const associates = (data.associates || []).map((a: any) => ({
      ...a, role: a.role || "Client Associate", isAdvisor: false,
      tickets: a.tickets || "12", calls: a.calls || "8",
      crd: "-", pin: a.pin || getDeterministicPin(a.name + "associate")
    }));
    return [...advisors, ...associates];
  }, [data]);

  useEffect(() => {
    if (isEditMode) {
      setEditedMembers(JSON.parse(JSON.stringify(teamMembers)));
    }
  }, [isEditMode, teamMembers]);

  const fetchFirmData = useCallback(async (isInitial = false) => {
    if (staticData) {
      if (isInitial) setLoading(false);
      return;
    }

    if (isInitial) setLoading(true);

    try {
      const { data: supabaseData, error } = await supabase
        .from('partner_firms')
        .select('*, firm_staff(*)')
        .eq('name', decoded)
        .single();

      if (supabaseData) {
        let advisors, associates;
        if (supabaseData.firm_staff && supabaseData.firm_staff.length > 0) {
          advisors = supabaseData.firm_staff.filter((s: any) => s.is_advisor);
          associates = supabaseData.firm_staff.filter((s: any) => !s.is_advisor);
        } else {
          const clients = generateClients(supabaseData);
          advisors = clients.filter(c => c.isAdvisor);
          associates = clients.filter(c => !c.isAdvisor);
        }

        setDbFirmData({
          id: supabaseData.id,
          firmInfo: {
            crd: (100000 + getConsistentIndex(supabaseData.name) % 900000).toString(),
            phone: supabaseData.phone,
            email: supabaseData.email,
            address: "101 Market St, San Francisco, CA 94105",
            ip: supabaseData.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 3)
          },
          tags: supabaseData.tags || [],
          custodians: supabaseData.tags || [],
          advisors,
          associates
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (isInitial) setLoading(false);
    }
  }, [decoded, staticData]);

  const handleExport = useCallback(() => {
    if (!teamMembers.length) return toast.error("No data to export");
    const exportData = teamMembers.map(m => flattenData(m, decoded));
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Staff");
    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([buffer]), `${decoded.replace(/ /g, '_')}_Export.xlsx`);
    toast.success("Downloaded");
  }, [teamMembers, decoded]);

  // Initial load
  useEffect(() => {
    fetchFirmData(true);
  }, [fetchFirmData]);

  // Maven Refresh Listeners - NEVER toggle global loading spinner
  useEffect(() => {
    const handleMavenUpdate = () => fetchFirmData(false);
    window.addEventListener('maven-db-updated', handleMavenUpdate);
    window.addEventListener('maven-export-requested', handleExport);
    return () => {
      window.removeEventListener('maven-db-updated', handleMavenUpdate);
      window.removeEventListener('maven-export-requested', handleExport);
    };
  }, [fetchFirmData, handleExport]);

  const saveNewStaff = async () => {
    if (!(data as any)?.id) return toast.error("Firm ID missing");
    try {
      const { error } = await supabase.from('firm_staff').insert([{
        firm_id: (data as any).id, ...addForm, is_advisor: addForm.role === "Financial Advisor"
      }]);
      if (error) throw error;
      toast.success("Staff member added");
      fetchFirmData(false);
      setAddModalOpen(false);
    } catch (e) { toast.error("Error adding staff"); }
  };

  const handleUpdateStaff = async () => {
    if (!editingStaff?.id) return;
    try {
      const { error } = await supabase.from("firm_staff").update({
        ...editForm, is_advisor: editForm.role === "Financial Advisor"
      }).eq("id", editingStaff.id);
      if (error) throw error;
      toast.success("Staff updated");
      fetchFirmData(false);
      setEditModalOpen(false);
    } catch (e) { toast.error("Error updating staff"); }
  };

  if (loading) return <div className="h-screen w-full flex items-center justify-center text-primary"><Loader2 className="h-12 w-12 animate-spin" /></div>;
  if (!data) return <div className="p-10 font-bold text-foreground">Record not found</div>;

  return (
    <div className="p-6 md:p-12 space-y-10 text-foreground animate-in fade-in duration-700 w-full overflow-y-auto scrollbar-hide max-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-10">
        <div>
          <div className="flex items-center gap-4 flex-wrap">
            <h1 className="text-5xl font-bold tracking-tight">{decoded}</h1>
            <div className="flex gap-2 items-center">
              <input type="file" ref={firmDocsInputRef} className="hidden" onChange={handleFileChange} />
              <input type="file" ref={miscDocsInputRef} className="hidden" onChange={handleFileChange} />

              <Button
                variant="secondary"
                onClick={() => firmDocsInputRef.current?.click()}
                className="rounded-xl h-10 border-none bg-zinc-800/40 hover:bg-zinc-800/60 dark:bg-zinc-800/60 dark:hover:bg-zinc-800/80 transition-all group px-4"
              >
                <Download className="h-4 w-4 text-white group-hover:text-emerald-500 transition-colors mr-2" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">{data?.firmInfo?.ip || "FIRM"} DOCUMENTS</span>
              </Button>

              <Button
                variant="secondary"
                onClick={() => miscDocsInputRef.current?.click()}
                className="rounded-xl h-10 border-none bg-zinc-800/40 hover:bg-zinc-800/60 dark:bg-zinc-800/60 dark:hover:bg-zinc-800/80 transition-all group px-4"
              >
                <Download className="h-4 w-4 text-white group-hover:text-blue-500 transition-colors mr-2" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">MISC DOCUMENTS</span>
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {data?.tags?.map((tag: string) => (
              <span key={tag} className={cn("px-3 py-1 rounded-full text-xs font-semibold border backdrop-blur-sm", tagColors[tag] || "bg-muted text-muted-foreground border-border")}>{tag}</span>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl px-3 dark:bg-secondary dark:hover:bg-secondary/80 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors" onClick={handleExport}><Download className="h-4 w-4 text-white" /></Button>
          <Button className="rounded-xl bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition-all font-semibold" onClick={() => {
            setAddForm({ name: "", email: "", phone: "", role: "Financial Advisor", pin: getDeterministicPin(Date.now().toString()), crd: getDeterministicCrd(Date.now().toString()) });
            setAddModalOpen(true);
          }}>Add Contact</Button>
        </div>
      </div>

      <Card className="p-6 bg-card border border-border/10 shadow-sm rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between py-4 mb-6 bg-muted/30 -mx-6 -mt-6 px-6">
          <div className="grid grid-cols-2 md:grid-cols-6 text-sm font-bold text-muted-foreground uppercase tracking-widest items-center flex-1">
            <div className="text-center">CRD</div><div className="text-center">Phone</div><div className="hidden md:block col-span-2 text-center">Address</div><div className="hidden md:block text-center">Email</div><div className="hidden md:block"></div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 rounded-full hover:bg-white/10 text-white/50 hover:text-white ml-4"
              >
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32 bg-zinc-900 border-white/10 text-white rounded-xl">
              <DropdownMenuItem
                className="cursor-pointer hover:bg-white/5 focus:bg-white/5 gap-2"
                onClick={() => {
                  setEditFirmForm({ name: decoded, phone: data.firmInfo?.phone || "", email: data.firmInfo?.email || "", crd: data.firmInfo?.crd || "", address: data.firmInfo?.address || "" });
                  setEditFirmModalOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 items-center text-base gap-y-4">
          <div className="font-medium text-center">{data.firmInfo?.crd || "-"}</div>
          <div className="font-medium text-center">{data.firmInfo?.phone || "-"}</div>
          <div className="hidden md:block col-span-2 truncate font-medium text-center">{data.firmInfo?.address || "-"}</div>
          <div className="hidden md:block truncate font-medium text-center">{data.firmInfo?.email || "-"}</div>
          <div className="hidden md:block">
            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full hover:bg-white/10 text-white/50 hover:text-white">
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-32 bg-zinc-900 border-white/10 text-white rounded-xl">
                  <DropdownMenuItem disabled>No actions</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </Card>

      <Card className="bg-card border border-border/10 shadow-sm rounded-2xl overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow className="hover:bg-transparent border-border/10">
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground py-5 text-center">Full Name</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">Title</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">PIN</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">CRD</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">Email</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">Phone</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">Calls</TableHead>
              <TableHead className="font-bold text-sm uppercase tracking-widest text-muted-foreground text-center">Tickets</TableHead>
              <TableHead className="text-right pr-6">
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
                      onClick={() => setIsEditMode(!isEditMode)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{isEditMode ? 'Done' : 'Edit'}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(isEditMode ? editedMembers : teamMembers).map((m: any, index: number) => (
              <TableRow key={m.id || m.email || m.name} className="hover:bg-muted/50 transition-colors border-border/10 border-b last:border-0 h-20 text-base">
                <TableCell className="font-bold text-center">
                  {isEditMode ? (
                    <input
                      type="text"
                      value={m.name}
                      onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                      className="w-full bg-transparent border border-white/10 rounded px-2 py-1 text-center focus:border-emerald-500 focus:outline-none"
                    />
                  ) : m.name}
                </TableCell>
                <TableCell className="text-center">
                  {isEditMode ? (
                    <input
                      type="text"
                      value={m.role}
                      onChange={(e) => handleFieldChange(index, 'role', e.target.value)}
                      className="w-full bg-transparent border border-white/10 rounded px-2 py-1 text-center focus:border-emerald-500 focus:outline-none"
                    />
                  ) : (
                    <span className={cn("text-xs font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-white/5", m.isAdvisor ? "text-emerald-500" : "text-blue-500")}>
                      {m.role}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-center font-bold font-mono">
                  {isEditMode ? (
                    <input
                      type="text"
                      value={m.pin}
                      onChange={(e) => handleFieldChange(index, 'pin', e.target.value)}
                      className="w-full bg-transparent border border-white/10 rounded px-2 py-1 text-center font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  ) : m.pin}
                </TableCell>
                <TableCell className="text-center font-bold">
                  {isEditMode ? (
                    <input
                      type="text"
                      value={m.crd}
                      onChange={(e) => handleFieldChange(index, 'crd', e.target.value)}
                      className="w-full bg-transparent border border-white/10 rounded px-2 py-1 text-center focus:border-emerald-500 focus:outline-none"
                    />
                  ) : m.crd}
                </TableCell>
                <TableCell className="text-center font-semibold text-sm opacity-80">
                  {isEditMode ? (
                    <input
                      type="email"
                      value={m.email}
                      onChange={(e) => handleFieldChange(index, 'email', e.target.value)}
                      className="w-full bg-transparent border border-white/10 rounded px-2 py-1 text-center focus:border-emerald-500 focus:outline-none"
                    />
                  ) : m.email}
                </TableCell>
                <TableCell className="text-center font-bold">
                  {isEditMode ? (
                    <input
                      type="tel"
                      value={m.phone || ''}
                      onChange={(e) => handleFieldChange(index, 'phone', e.target.value)}
                      className="w-full bg-transparent border border-white/10 rounded px-2 py-1 text-center focus:border-emerald-500 focus:outline-none"
                    />
                  ) : (m.phone || "-")}
                </TableCell>
                <TableCell className="text-center font-bold">{m.calls}</TableCell>
                <TableCell className="text-center font-bold">{m.tickets}</TableCell>
                <TableCell className="text-center">
                  {isEditMode ? (
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleSaveRow(index)}
                        className="h-8 w-8 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-500 flex items-center justify-center transition-colors"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteRow(index)}
                        className="h-8 w-8 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-500 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end pr-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full hover:bg-white/10 text-white/50 hover:text-white">
                            <ChevronDown className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-32 bg-zinc-900 border-white/10 text-white rounded-xl">
                          <DropdownMenuItem disabled>No actions</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <CustodianCodesGrid
        firmId={(data as any).id}
        initialCustodians={data.custodians || data.tags || []}
        staff={teamMembers.map(m => m.name)}
      />

      {/* MODALS */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="rounded-3xl border-border/10 bg-background/40 backdrop-blur-xl shadow-2xl border">
          <DialogHeader><DialogTitle className="text-2xl font-bold">New Staff Configuration</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Member Full Name</Label>
              <Input placeholder="E.g. James Wilson" className="rounded-xl border-border/40" value={addForm.name} onChange={e => setAddForm({ ...addForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Primary Working Email</Label>
              <Input placeholder="james.w@firm.com" className="rounded-xl border-border/40" value={addForm.email} onChange={e => setAddForm({ ...addForm, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Organizational Designation</Label>
              <Select value={addForm.role} onValueChange={v => setAddForm({ ...addForm, role: v })}>
                <SelectTrigger className="rounded-xl border-border/40"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="Financial Advisor">Financial Advisor</SelectItem>
                  <SelectItem value="Client Associate">Client Associate</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => setAddModalOpen(false)}>Discard</Button>
            <Button className="rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20" onClick={saveNewStaff}>Confirm Member</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="rounded-3xl border-border/10 bg-background/40 backdrop-blur-xl shadow-2xl border">
          <DialogHeader><DialogTitle className="text-2xl font-bold">Update Profile Access</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Verified Name</Label>
              <Input value={editForm.name} className="rounded-xl border-border/40" onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Business Email Route</Label>
              <Input value={editForm.email} className="rounded-xl border-border/40" onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => setEditModalOpen(false)}>Cancel Changes</Button>
            <Button className="rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20" onClick={handleUpdateStaff}>Commit Updates</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editFirmModalOpen} onOpenChange={setEditFirmModalOpen}>
        <DialogContent className="rounded-3xl border-border/10 bg-background/40 backdrop-blur-xl shadow-2xl border">
          <DialogHeader><DialogTitle className="text-2xl font-bold">Organizational Systems</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">General Line Phone</Label>
              <Input className="rounded-xl border-border/40" value={editFirmForm.phone} onChange={e => setEditFirmForm({ ...editFirmForm, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Administrative Email</Label>
              <Input className="rounded-xl border-border/40" value={editFirmForm.email} onChange={e => setEditFirmForm({ ...editFirmForm, email: e.target.value })} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => setEditFirmModalOpen(false)}>Go Back</Button>
            <Button className="rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20" onClick={async () => {
              const firmId = (data as any)?.id;
              if (!firmId) return toast.error("System update failed: ID missing");
              const { error } = await supabase.from('partner_firms').update({ phone: editFirmForm.phone, email: editFirmForm.email }).eq('id', firmId);
              if (error) toast.error("System update failed"); else { toast.success("Organization synchronization complete"); fetchFirmData(false); setEditFirmModalOpen(false); }
            }}>Update Infrastructure</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div >
  );
}

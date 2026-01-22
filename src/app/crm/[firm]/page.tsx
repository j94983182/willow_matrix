"use client";

import { useParams } from "next/navigation";
import { useState, useEffect, useMemo, useCallback } from "react";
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
import CrmFooterSection from "@/components/crm/CrmFooterSection";
import { ChevronDown, Loader2, Download } from "lucide-react";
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
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", role: "Financial Advisor", pin: "", crd: "" });
  const [editFirmForm, setEditFirmForm] = useState({ name: "", phone: "", email: "", crd: "", address: "" });
  const [addForm, setAddForm] = useState({ name: "", email: "", phone: "", role: "Financial Advisor", pin: "", crd: "" });

  const data = useMemo(() => staticData || dbFirmData, [staticData, dbFirmData]);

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
    <div className="p-6 md:p-10 space-y-6 text-foreground animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-10">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">{decoded}</h1>
          <div className="flex flex-wrap gap-2 mt-3">
            {data.tags?.map((tag: string) => (
              <span key={tag} className={cn("px-3 py-1 rounded-full text-xs font-semibold border backdrop-blur-sm", tagColors[tag] || "bg-muted text-muted-foreground border-border")}>{tag}</span>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl" onClick={handleExport}><Download className="h-4 w-4 mr-2" />Export</Button>
          <Button className="rounded-xl bg-blue-600 hover:bg-blue-500 text-white" onClick={() => {
            setAddForm({ name: "", email: "", phone: "", role: "Financial Advisor", pin: getDeterministicPin(Date.now().toString()), crd: getDeterministicCrd(Date.now().toString()) });
            setAddModalOpen(true);
          }}>+ Add Contact</Button>
        </div>
      </div>

      <Card className="p-6 border-border/50 bg-card/50 backdrop-blur-sm shadow-xl rounded-2xl overflow-hidden border">
        <div className="grid grid-cols-2 md:grid-cols-7 text-xs font-bold text-muted-foreground uppercase tracking-widest pb-3 border-b border-border/50 mb-4">
          <div>CRD</div><div>Phone</div><div className="hidden md:block col-span-2">Address</div><div className="hidden md:block">Email</div><div className="hidden md:block"></div><div className="text-right">Action</div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-7 items-center text-sm gap-y-4">
          <div className="font-medium">{data.firmInfo?.crd || "-"}</div>
          <div className="font-medium">{data.firmInfo?.phone || "-"}</div>
          <div className="hidden md:block col-span-2 truncate text-muted-foreground">{data.firmInfo?.address || "-"}</div>
          <div className="hidden md:block truncate text-muted-foreground">{data.firmInfo?.email || "-"}</div>
          <div className="hidden md:block"></div>
          <div className="text-right">
            <Button variant="ghost" size="sm" className="h-8 rounded-lg text-blue-500 hover:bg-blue-500/10 font-semibold" onClick={() => {
              setEditFirmForm({ name: decoded, phone: data.firmInfo?.phone || "", email: data.firmInfo?.email || "", crd: data.firmInfo?.crd || "", address: data.firmInfo?.address || "" });
              setEditFirmModalOpen(true);
            }}>Manage Firm</Button>
          </div>
        </div>
      </Card>

      <Card className="border-border/50 bg-card/30 backdrop-blur-sm shadow-2xl rounded-2xl overflow-hidden border">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow className="hover:bg-transparent border-border/50">
              <TableHead className="font-bold text-xs uppercase tracking-widest text-muted-foreground py-4 pl-6">Full Name</TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Title</TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Internal Pin</TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Professional CRD</TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Business Email</TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-widest text-muted-foreground text-right pr-6">Management</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teamMembers.map((m: any) => (
              <TableRow key={m.id || m.email || m.name} className="hover:bg-blue-500/5 transition-colors border-border/50 border-b last:border-0 h-16">
                <TableCell className="font-semibold pl-6">{m.name}</TableCell>
                <TableCell>
                  <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tighter", m.isAdvisor ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-blue-500/10 text-blue-500 border border-blue-500/20")}>
                    {m.role}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-muted-foreground text-xs">
                  <span className="blur-[3px] hover:blur-none transition-all cursor-help" title="Hover to reveal PIN">
                    {m.pin}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-muted-foreground text-xs">{m.crd}</TableCell>
                <TableCell className="text-muted-foreground transition-all hover:text-foreground">{m.email}</TableCell>
                <TableCell className="text-right pr-6">
                  <Button variant="ghost" size="sm" className="h-8 rounded-lg hover:text-primary hover:bg-primary/5 transition-all" onClick={() => {
                    setEditingStaff(m);
                    setEditForm({ name: m.name, email: m.email, phone: m.phone || "", role: m.role, pin: m.pin, crd: m.crd });
                    setEditModalOpen(true);
                  }}>Edit</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <CrmFooterSection firm={data} custodians={data.custodians || []} />

      {/* MODALS */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="rounded-3xl border-border/50 bg-background/95 backdrop-blur-xl shadow-2xl border">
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
        <DialogContent className="rounded-3xl border-border/50 bg-background/95 backdrop-blur-xl shadow-2xl border">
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
        <DialogContent className="rounded-3xl border-border/50 bg-background/95 backdrop-blur-xl shadow-2xl border">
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
    </div>
  );
}

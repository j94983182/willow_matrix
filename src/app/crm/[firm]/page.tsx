"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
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
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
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
import { ChevronDown, Loader2, Download, FileText, MoreVertical, Pencil, Plus, Check, Trash2, Mail, Ticket, Phone, X, BarChart2, RotateCcw, Edit } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import { Checkbox } from "@/components/ui/checkbox";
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

const getCustodianAbbreviation = (custodian: string) => {
  const abbreviations: Record<string, string> = {
    'Pershing': 'LLC',
    'PAS': 'PAS',
    'Schwab': 'SAC',
    'Fidelity': 'WC',
    'Goldman': 'GS'
  };
  return abbreviations[custodian] || custodian;
};

const generateLoginId = (name: string, custodian: string) => {
  const parts = name.trim().split(/\s+/);
  const firstName = parts[0] || "";
  const lastName = parts[parts.length - 1] || "";
  const firstInitial = firstName.charAt(0).toUpperCase();

  switch (custodian) {
    case "Schwab":
      // First letter of first name + first 5 of last name
      return `${firstInitial}${lastName.substring(0, 5).toUpperCase()}`;
    case "Fidelity":
      // First 3 of last name + 3 numbers (deterministically generated)
      const numForFidelity = (getConsistentIndex(name) % 900) + 100;
      return `${lastName.substring(0, 3).toUpperCase()}${numForFidelity}`;
    case "PAS":
      // "PAS" + first letter of first name + first 4 of last name
      return `PAS${firstInitial}${lastName.substring(0, 4).toUpperCase()}`;
    case "Goldman":
      // "GS" + first 5 letters of last name
      return `GS${lastName.substring(0, 5).toUpperCase()}`;
    case "Pershing":
    default:
      // "PPTQ" + first letter of first name + first 3 of last name
      return `PPTQ${firstInitial}${lastName.substring(0, 3).toUpperCase()}`;
  }
};

const getDeterministicLoginId = (name: string) => generateLoginId(name, "Pershing"); // Fallback for backwards compatibility

const getTechStack = (name: string) => {
  const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);

  const stacks: string[] = [];

  // Deterministically pick items
  if (hash % 2 === 0) stacks.push("Orion Eclipse");
  if (hash % 3 === 0) stacks.push("Adhesion");
  if (hash % 5 === 0 || stacks.length === 0) stacks.push("Moment");

  // Ensure unique and sort for consistency
  return Array.from(new Set(stacks)).sort();
};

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

const flattenData = (member: any, firmName: string) => {
  const stacks = (member.tech_stack !== undefined && member.tech_stack !== null)
    ? member.tech_stack
    : getTechStack(member.name);

  return {
    "Firm Name": firmName,
    "Name": member.name,
    "Role": member.role,
    "Login ID": member.loginId,
    "PIN": member.pin,
    "CRD": member.crd,
    "Email": member.email,
    "Phone": member.phone || "N/A",
    "Tech Stack": Array.isArray(stacks) ? stacks.join(", ") : stacks,
    "Tickets": member.tickets || "0",
    "Calls": member.calls || "0"
  };
};

export default function FirmProfile() {
  const { firm } = useParams();
  const router = useRouter();
  const decoded = decodeURIComponent(firm as string);
  const staticData = firmDetails[decoded as keyof typeof firmDetails];

  const [dbFirmData, setDbFirmData] = useState<any>(null);
  const [loading, setLoading] = useState(!staticData);
  const [custodianRefresh, setCustodianRefresh] = useState(0);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFirmModalOpen, setEditFirmModalOpen] = useState(false);
  const [isEditingFirm, setIsEditingFirm] = useState(false);

  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);
  const [editedMembers, setEditedMembers] = useState<any[]>([]);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", role: "Financial Advisor", pin: "", crd: "" });
  const [editFirmForm, setEditFirmForm] = useState({ name: "", phone: "", email: "", crd: "", address: "" });
  const [addForm, setAddForm] = useState({ name: "", email: "", phone: "", role: "Financial Advisor", pin: "", crd: "" });
  const [deleteConfirmMember, setDeleteConfirmMember] = useState<any>(null);
  const [deactivationNotes, setDeactivationNotes] = useState("");

  // State for available custodians, defaulted to full list initially but will be filtered by firm data
  const [availableCustodians, setAvailableCustodians] = useState<string[]>(["Pershing"]);
  const [custodianView, setCustodianView] = useState("Pershing");

  const toggleCustodianView = () => {
    setCustodianView(prev => {
      const idx = availableCustodians.indexOf(prev);
      if (idx === -1) return availableCustodians[0] || "Pershing";
      return availableCustodians[(idx + 1) % availableCustodians.length];
    });
  };

  const data = useMemo(() => dbFirmData || staticData, [staticData, dbFirmData]);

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

  const handleTechStackChange = (index: number, value: string[]) => {
    setEditedMembers(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], tech_stack: value };
      return updated;
    });
  };

  const handleSaveRow = async (index: number) => {
    const memberToUpdate = editedMembers[index];
    const originalMember = teamMembers[index];

    // If it's dummy data (no ID), we can't save to DB yet (unless we handle insert, but assuming edit existing)
    if (!memberToUpdate.id) {
      toast.error("Cannot edit generated dummy data. Add a real member first.");
      return;
    }

    try {
      const { error } = await supabase
        .from('firm_staff')
        .update({
          name: memberToUpdate.name,
          role: memberToUpdate.role,
          email: memberToUpdate.email,
          phone: memberToUpdate.phone,
          pin: memberToUpdate.pin,
          crd: memberToUpdate.crd,
          tech_stack: memberToUpdate.tech_stack,
          is_advisor: memberToUpdate.role === "Financial Advisor"
        })
        .eq('id', memberToUpdate.id);

      if (error) throw error;

      // If name changed, update custodian codes assigned to this person
      if (originalMember && originalMember.name !== memberToUpdate.name) {
        const firmId = (data as any)?.id;
        if (firmId) {
          try {
            // Fetch all custodian codes for this firm
            const { data: custodianCodes, error: fetchError } = await supabase
              .from('custodian_codes')
              .select('*')
              .eq('firm_id', firmId);

            if (fetchError) throw fetchError;

            // Update each code that has the old name in assigned_to
            if (custodianCodes) {
              for (const code of custodianCodes) {
                if (code.assigned_to) {
                  // assigned_to can have multiple names separated by commas
                  const names = code.assigned_to.split(',').map((n: string) => n.trim());
                  const updatedNames = names.map((n: string) =>
                    n === originalMember.name ? memberToUpdate.name : n
                  );

                  // Only update if the name was actually in the list
                  if (names.some((n: string) => n === originalMember.name)) {
                    const { error: updateError } = await supabase
                      .from('custodian_codes')
                      .update({ assigned_to: updatedNames.join(', ') })
                      .eq('id', code.id);

                    if (updateError) {
                      console.error('Failed to update custodian code:', updateError);
                    }
                  }
                }
              }
            }
          } catch (e) {
            console.error('Error updating custodian codes:', e);
            // Don't fail the whole operation, just log it
          }
        }
      }

      toast.success("Changes saved");
      fetchFirmData(false); // Refresh data source
      setCustodianRefresh(prev => prev + 1); // Trigger custodian codes refetch
      setEditingRowIndex(null); // Exit edit mode after save
    } catch (e) {
      console.error(e);
      toast.error("Failed to save changes");
    }
  };

  const handleDeleteRow = async (index: number, notes: string) => {
    const memberToDelete = teamMembers[index];

    if (!memberToDelete.id) {
      setEditedMembers(prev => prev.filter((_, i) => i !== index));
      toast.success("Dummy row removed");
      return;
    }

    try {
      const { error } = await supabase
        .from('firm_staff')
        .update({
          is_active: false,
          deactivation_notes: notes,
          deactivated_at: new Date().toISOString()
        })
        .eq('id', memberToDelete.id);

      if (error) throw error;

      toast.success("Member deactivated for compliance");
      fetchFirmData(false);
    } catch (e: any) {
      console.error("Deactivation error details:", e);
      toast.error(`Failed to deactivate member: ${e.message || "Unknown error"}`);
    }
  };

  const handleReactivateMember = async (member: any) => {
    try {
      const { error } = await supabase
        .from('firm_staff')
        .update({
          is_active: true,
          deactivation_notes: null,
          deactivated_at: null
        })
        .eq('id', member.id);

      if (error) throw error;

      toast.success("Member reactivated successfully");
      fetchFirmData(false);
    } catch (e: any) {
      console.error("Reactivation error:", e);
      toast.error("Failed to reactivate member");
    }
  };

  const teamMembers = useMemo(() => {
    if (!data) return [];
    const advisors = (data.advisors || []).map((a: any) => ({
      ...a, role: "Financial Advisor", isAdvisor: true,
      tickets: a.tickets || "5", calls: a.calls || "3",
      crd: a.crd || getDeterministicCrd(a.name + "advisor"),
      pin: a.pin || getDeterministicPin(a.name + "advisor"),
      loginId: a.loginId || getDeterministicLoginId(a.name),
      isActive: a.is_active !== false,
      deactivationNotes: a.deactivation_notes,
      deactivatedAt: a.deactivated_at
    }));
    const associates = (data.associates || []).map((a: any) => ({
      ...a, role: a.role || "Client Associate", isAdvisor: false,
      tickets: a.tickets || "12", calls: a.calls || "8",
      crd: "-", pin: a.pin || getDeterministicPin(a.name + "associate"),
      loginId: a.loginId || getDeterministicLoginId(a.name),
      isActive: a.is_active !== false,
      deactivationNotes: a.deactivation_notes,
      deactivatedAt: a.deactivated_at
    }));
    // Sort to keep inactive members at the bottom if desired, or just maintain order
    return [...advisors, ...associates].sort((a, b) => (a.isActive === b.isActive) ? 0 : a.isActive ? -1 : 1);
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

        const firmTags = supabaseData.tags || [];

        // Filter the master list of custodians based on what tags the firm has. 
        // If no matching tags found, default to Pershing to show *something*.
        const ALL_POSSIBLE_CUSTODIANS = ["Pershing", "Schwab", "Fidelity", "PAS", "Goldman"];
        const filteredCustodians = ALL_POSSIBLE_CUSTODIANS.filter(c => firmTags.includes(c));
        const finalCustodians = filteredCustodians.length > 0 ? filteredCustodians : ["Pershing"];

        setAvailableCustodians(finalCustodians);

        // Reset view if current view is not in available list
        setCustodianView(prev => finalCustodians.includes(prev) ? prev : finalCustodians[0]);

        setDbFirmData({
          id: supabaseData.id,
          firmInfo: {
            crd: (100000 + getConsistentIndex(supabaseData.name) % 900000).toString(),
            phone: supabaseData.phone,
            email: supabaseData.email,
            address: "101 Market St, San Francisco, CA 94105",
            ip: supabaseData.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 3)
          },
          tags: firmTags,
          custodians: firmTags,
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
    <div className="font-geist p-6 md:p-12 space-y-10 text-foreground animate-in fade-in duration-700 w-full overflow-y-auto scrollbar-hide max-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-10">
        <div>
          <div className="flex items-center gap-4 flex-wrap">
            <h1 className="text-4xl font-bold tracking-tight">{decoded}</h1>
            <div className="flex gap-2 items-center">
              <input type="file" ref={firmDocsInputRef} className="hidden" onChange={handleFileChange} />
              <input type="file" ref={miscDocsInputRef} className="hidden" onChange={handleFileChange} />

              <Button
                variant="secondary"
                onClick={() => firmDocsInputRef.current?.click()}
                className="rounded-xl h-10 border border-border bg-muted/50 hover:bg-muted transition-all group px-4"
              >
                <Download className="h-4 w-4 text-muted-foreground group-hover:text-emerald-500 transition-colors mr-2" />
                <span className="text-[14px] font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground">{data?.firmInfo?.ip || "FIRM"} DOCUMENTS</span>
              </Button>

              <Button
                variant="secondary"
                onClick={() => miscDocsInputRef.current?.click()}
                className="rounded-xl h-10 border border-border bg-muted/50 hover:bg-muted transition-all group px-4"
              >
                <Download className="h-4 w-4 text-muted-foreground group-hover:text-blue-500 transition-colors mr-2" />
                <span className="text-[14px] font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground">MISC DOCUMENTS</span>
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {data?.tags?.map((tag: string) => (
              <span key={tag} className={cn("px-3 py-1 rounded-full text-[14px] font-semibold border backdrop-blur-sm", tagColors[tag] || "bg-muted text-muted-foreground border-border")}>{tag}</span>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl px-3 bg-muted/50 border-border hover:bg-muted hover:text-emerald-500 transition-colors" onClick={handleExport}>
            <Download className="h-4 w-4 text-muted-foreground group-hover:text-emerald-500" />
          </Button>
          <Button className="rounded-xl bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition-all font-semibold" onClick={() => {
            setAddForm({ name: "", email: "", phone: "", role: "Financial Advisor", pin: getDeterministicPin(Date.now().toString()), crd: getDeterministicCrd(Date.now().toString()) });
            setAddModalOpen(true);
          }}>Add Contact</Button>
        </div>
      </div>

      <Card className="bg-card border border-border/10 shadow-sm rounded-2xl overflow-hidden">
        {/* Row 1: Headers */}
        <div className="px-6 py-3 bg-muted/30 border-b border-border/10 dark:border-white/5">
          <div className="flex w-full justify-between items-center gap-6 text-[14px] font-bold text-foreground uppercase tracking-widest opacity-100">
            <div className="flex-1 hidden md:block text-left">Team Email</div>
            <div className="flex-1 text-left">Phone</div>
            <div className="flex-[2] hidden md:block text-left">Address</div>
            <div className="flex-1 text-left">CRD</div>
            <div className="flex-1 hidden md:block text-left">Total Aum</div>
            <div className="flex-1 hidden md:block text-left">Total Accts</div>
            <div className="w-[100px] hidden md:block text-left shrink-0">Efficiency</div>
            <div className="w-[50px] hidden md:block shrink-0"></div>
          </div>
        </div>

        {/* Row 2: Data */}
        <div className="px-6 py-4">
          <div className="flex w-full justify-between items-center gap-6 text-[15px] font-medium text-muted-foreground tracking-widest capitalize">
            <div className="flex-1 hidden md:block text-left truncate">
              {isEditingFirm ? (
                <input
                  type="email"
                  value={editFirmForm.email}
                  onChange={(e) => setEditFirmForm(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full bg-transparent border border-white/10 rounded px-2 py-1 focus:border-emerald-500 focus:outline-none text-[15px]"
                />
              ) : (
                <span
                  className="cursor-pointer hover:text-emerald-500 transition-colors"
                  title={data.firmInfo?.email}
                  onClick={() => { navigator.clipboard.writeText(data.firmInfo?.email || ""); toast.success("Copied email"); }}
                >
                  {data.firmInfo?.email || "-"}
                </span>
              )}
            </div>
            <div className="flex-1 text-left">
              {isEditingFirm ? (
                <input
                  type="tel"
                  value={editFirmForm.phone}
                  onChange={(e) => setEditFirmForm(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full bg-transparent border border-border/20 rounded px-2 py-1 focus:border-emerald-500 focus:outline-none text-[15px]"
                />
              ) : (data.firmInfo?.phone || "-")}
            </div>
            <div className="flex-[2] hidden md:block text-left truncate" title={data.firmInfo?.address || ""}>
              {isEditingFirm ? (
                <input
                  type="text"
                  value={editFirmForm.address}
                  onChange={(e) => setEditFirmForm(prev => ({ ...prev, address: e.target.value }))}
                  className="w-full bg-transparent border border-border/20 rounded px-2 py-1 focus:border-emerald-500 focus:outline-none text-[15px]"
                />
              ) : (
                <span
                  className="cursor-pointer hover:text-emerald-500 transition-colors"
                  title={data.firmInfo?.address}
                  onClick={() => { navigator.clipboard.writeText(data.firmInfo?.address || ""); toast.success("Copied address"); }}
                >
                  {data.firmInfo?.address || "-"}
                </span>
              )}
            </div>
            <div className="flex-1 text-left">
              {isEditingFirm ? (
                <input
                  type="text"
                  value={editFirmForm.crd}
                  onChange={(e) => setEditFirmForm(prev => ({ ...prev, crd: e.target.value }))}
                  className="w-full bg-transparent border border-border/20 rounded px-2 py-1 focus:border-emerald-500 focus:outline-none text-[15px]"
                />
              ) : (data.firmInfo?.crd || "-")}
            </div>
            <div className="flex-1 hidden md:block text-left font-semibold">
              ${(parseInt(data.firmInfo?.crd || "99") % 9) + 1}.{(parseInt(data.firmInfo?.crd || "88") % 9)}B
            </div>
            <div className="flex-1 hidden md:block text-left font-semibold">
              {(parseInt(data.firmInfo?.crd || "99") % 1500) + 400}
            </div>
            <div className="w-[100px] hidden md:block text-left font-semibold shrink-0">
              {(() => {
                const calls = teamMembers.reduce((acc, m) => acc + (parseInt(m.calls || "0") || 0), 0);
                const tickets = teamMembers.reduce((acc, m) => acc + (parseInt(m.tickets || "0") || 0), 0);
                const interactions = calls + (tickets * 1.5);

                const employees = teamMembers.length || 1;
                const accts = (parseInt(data.firmInfo?.crd || "99") % 1500) + 400;
                const staffDensity = employees / accts;

                const aumBillions = ((parseInt(data.firmInfo?.crd || "99") % 9) + 1) + ((parseInt(data.firmInfo?.crd || "88") % 9) / 10);
                const aumMillions = aumBillions * 1000;

                // Formula: Efficiency = AUM / (Interaction Volume * Staff Density)
                // Scalar: / 30 to normalize to 0-100 scale
                const rawScore = aumMillions / (interactions * staffDensity || 0.001);
                const finalScore = Math.min(100, rawScore / 30);

                const color = finalScore > 75 ? "text-emerald-500" : finalScore > 40 ? "text-yellow-500" : "text-red-500";

                return (
                  <HoverCard>
                    <HoverCardTrigger asChild>
                      <span className={`${color} cursor-default border-b border-dashed border-foreground/20`}>{finalScore.toFixed(0)}</span>
                    </HoverCardTrigger>
                    <HoverCardContent className="w-80 bg-popover border border-border p-4 shadow-xl z-50">
                      <div className="space-y-3">
                        <h4 className="text-[14px] font-semibold text-foreground">Efficiency Score</h4>
                        <div className="text-[14px] text-muted-foreground space-y-1">
                          <p>Score reflects AUM value vs. operational drag.</p>
                          <div className="pt-2 grid grid-cols-2 gap-1 text-foreground">
                            <span>AUM Value:</span> <span className="text-right font-mono">${aumBillions.toFixed(2)}B</span>
                            <span>Total Accounts:</span> <span className="text-right font-mono">{accts}</span>
                            <span>Interactions:</span> <span className="text-right font-mono">{interactions.toFixed(1)}</span>
                            <span>Staff Density:</span> <span className="text-right font-mono">{staffDensity.toFixed(4)}</span>
                          </div>
                          <div className="pt-2 border-t border-border mt-2 flex justify-between items-center font-bold">
                            <span className="text-muted-foreground">Final Score:</span>
                            <span className={color}>{finalScore.toFixed(0)}</span>
                          </div>
                        </div>
                      </div>
                    </HoverCardContent>
                  </HoverCard>
                );
              })()}
            </div>

            {/* Action Button in the last column */}
            <div className="w-[50px] hidden md:flex justify-end shrink-0">
              {isEditingFirm ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      const currentData = dbFirmData || staticData;
                      const updated = {
                        ...currentData,
                        firmInfo: {
                          ...currentData.firmInfo,
                          email: editFirmForm.email,
                          phone: editFirmForm.phone,
                          address: editFirmForm.address,
                          crd: editFirmForm.crd
                        }
                      };
                      setDbFirmData(updated);

                      if (currentData.id) {
                        await supabase.from('partner_firms').update({
                          email: editFirmForm.email,
                          phone: editFirmForm.phone
                        }).eq('id', currentData.id);
                      }

                      setIsEditingFirm(false);
                      toast.success("Firm details updated");
                    }}
                    className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded transition-colors"
                    title="Save"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </button>
                  <button
                    onClick={() => setIsEditingFirm(false)}
                    className="p-1 text-red-400 hover:bg-red-500/10 rounded transition-colors"
                    title="Cancel"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40 bg-popover border border-border text-popover-foreground rounded-xl p-1">
                    <DropdownMenuItem className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg" onClick={() => { if (data.firmInfo?.email) window.location.href = `mailto:${data.firmInfo.email}`; }}>
                      <Mail className="h-3.5 w-3.5 text-blue-500" />
                      <span className="text-[14px] font-medium">Email</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem asChild>
                      <Link href={`/tickets/create?firm=${encodeURIComponent(decoded || '')}`} className="flex w-full cursor-pointer items-center gap-2 rounded-lg py-1.5 px-2 text-[14px] font-medium hover:bg-accent focus:bg-accent">
                        <Ticket className="h-3.5 w-3.5 text-red-500" />
                        <span>Ticket</span>
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuItem className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg" onClick={() => { setEditFirmForm({ name: decoded, phone: data.firmInfo?.phone || "", email: data.firmInfo?.email || "", crd: data.firmInfo?.crd || "", address: data.firmInfo?.address || "" }); setIsEditingFirm(true); }}>
                      <Pencil className="h-3.5 w-3.5 text-amber-500" />
                      <span>Edit</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg">
                      <Phone className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="text-[14px] font-medium">Call</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 rounded-lg">
                      <BarChart2 className="h-3.5 w-3.5 text-purple-500" />
                      <span className="text-[14px] font-medium">Metrics</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </div>
      </Card>




      <Card className="bg-card border border-border/10 shadow-sm rounded-2xl overflow-hidden mt-6">
        <div className="w-full overflow-x-auto">
          <Table className="w-full table-fixed">
          <TableHeader className="bg-muted/30 border-b border-border/10 dark:border-white/5">
            <TableRow className="hover:bg-transparent border-none h-11">
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground py-2 text-left pl-6 pr-4 w-[16%]">Full Name</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[6%]">Title</TableHead>
              <TableHead
                className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[10%] cursor-pointer hover:text-emerald-400 select-none transition-colors whitespace-nowrap"
                onClick={toggleCustodianView}
                title="Click to toggle custodian view"
              >
                Login ID <span className="text-[10px] opacity-70 ml-1">({getCustodianAbbreviation(custodianView)})</span>
              </TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[7%]">PIN</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[18%]">Email</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[11%]">Phone</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[8%]">CRD</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[11%]">Tech Stack</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[6%]">Calls</TableHead>
              <TableHead className="font-bold text-[14px] uppercase tracking-widest text-foreground text-left py-2 px-4 w-[7%]">Tickets</TableHead>
              <TableHead className="w-[50px] px-0"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teamMembers.filter(m => m.isActive).length === 0 && (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-12 text-muted-foreground italic">
                  No active team members found.
                </TableCell>
              </TableRow>
            )}
            {teamMembers.filter(m => m.isActive).map((m: any, index: number) => {
              const isEditing = editingRowIndex === index;
              const displayMember = isEditing && editedMembers[index] ? editedMembers[index] : m;
              return (
                <TableRow
                  key={m.id || index}
                  className={cn(
                    "hover:bg-accent/50 transition-colors border-border/10 border-b last:border-0 h-10 text-[15px] font-bold capitalize tracking-widest text-muted-foreground relative",
                    index % 2 === 0 ? "bg-transparent" : "bg-muted/5",
                    !m.isActive && "opacity-40 grayscale-[0.5]"
                  )}
                >
                  <TableCell className="font-bold text-left pl-6 pr-4 truncate relative">
                    {isEditing ? (
                      <input
                        type="text"
                        value={displayMember.name}
                        onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                      />
                    ) : (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                "cursor-pointer hover:text-emerald-500 transition-colors truncate block",
                                !m.isActive && "line-through decoration-red-500/50"
                              )}
                              title={displayMember.name}
                              onClick={() => { navigator.clipboard.writeText(displayMember.name); toast.success("Copied name"); }}
                            >
                              {displayMember.name}
                            </span>
                          </TooltipTrigger>
                          {!m.isActive && (
                            <TooltipContent className="bg-popover border border-border p-3 shadow-xl max-w-xs">
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2 text-red-500">
                                  <Trash2 className="h-3 w-3" />
                                  <span className="text-[14px] font-bold uppercase tracking-widest">Compliance Deactivation</span>
                                </div>
                                <div className="text-[14px] text-muted-foreground">
                                  {m.deactivatedAt && new Date(m.deactivatedAt).toLocaleDateString()} at {m.deactivatedAt && new Date(m.deactivatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                                {m.deactivationNotes && (
                                  <div className="bg-muted/50 p-2 rounded text-[14px] italic text-foreground">
                                    "{m.deactivationNotes}"
                                  </div>
                                )}
                              </div>
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </TableCell>
                  <TableCell className="text-left px-4">
                    {isEditing ? (
                      <input
                        type="text"
                        value={displayMember.role}
                        onChange={(e) => handleFieldChange(index, 'role', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                      />
                    ) : (
                      <div className="flex items-center">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className={cn("text-[14px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border whitespace-nowrap cursor-default", displayMember.isAdvisor ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-blue-500/10 text-blue-500 border-blue-500/20")}>
                                {(displayMember.role || "").split(' ').map((w: string) => w.charAt(0)).join('')}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent className="bg-popover border border-border text-popover-foreground">
                              <p className="font-semibold">{displayMember.role}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-left font-bold px-4">
                    {isEditing ? (
                      <input
                        type="text"
                        value={displayMember.loginId || generateLoginId(displayMember.name, custodianView)}
                        onChange={(e) => handleFieldChange(index, 'loginId', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                      />
                    ) : (
                      <div className="truncate" title={generateLoginId(displayMember.name, custodianView)}>
                        {generateLoginId(displayMember.name, custodianView)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-left font-bold px-4">
                    {isEditing ? (
                      <input
                        type="text"
                        value={displayMember.pin}
                        onChange={(e) => handleFieldChange(index, 'pin', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                        disabled={!["Pershing", "PAS"].includes(custodianView)}
                      />
                    ) : (
                      <div className="truncate" title={["Pershing", "PAS"].includes(custodianView) ? displayMember.pin : "N/A"}>
                        {["Pershing", "PAS"].includes(custodianView) ? displayMember.pin : "N/A"}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-left font-bold text-muted-foreground px-4">
                    {isEditing ? (
                      <input
                        type="email"
                        value={displayMember.email}
                        onChange={(e) => handleFieldChange(index, 'email', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                      />
                    ) : (
                      <div className="truncate" title={displayMember.email}>
                        {displayMember.email}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-left font-bold text-muted-foreground px-4">
                    {isEditing ? (
                      <input
                        type="tel"
                        value={displayMember.phone || ''}
                        onChange={(e) => handleFieldChange(index, 'phone', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                      />
                    ) : (
                      <div title={displayMember.phone || "-"}>
                        {displayMember.phone || "-"}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-left font-bold px-4">
                    {isEditing ? (
                      <input
                        type="text"
                        value={displayMember.crd}
                        onChange={(e) => handleFieldChange(index, 'crd', e.target.value)}
                        className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                      />
                    ) : (
                      <div className="truncate" title={displayMember.crd}>
                        {displayMember.crd}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-left font-bold px-4">
                    {/* Tech Stack Column */}
                    {displayMember.isAdvisor ? (() => {
                      const stacks = (displayMember.tech_stack !== undefined && displayMember.tech_stack !== null)
                        ? displayMember.tech_stack
                        : getTechStack(displayMember.name);

                      if (isEditing) {
                        return (
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                className="h-8 w-full text-[13px] font-normal justify-start flex items-center bg-transparent border border-border/20 rounded px-2 text-left focus:border-emerald-500 focus:outline-none"
                              >
                                <span className="flex-1 truncate">
                                  {stacks && stacks.length > 0 ? `${stacks.length} Selected` : "Select Stack"}
                                </span>
                                <ChevronDown className="ml-2 h-3 w-3 opacity-50 shrink-0" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[200px] p-0 border border-border/20 shadow-lg" align="start">
                              <div className="p-2 space-y-2">
                                {["Orion", "Orion Eclipse", "Wove", "Adhesion", "Addepar", "eMoney", "Wealthbox", "+Subscribe"].map((option) => (
                                  <div key={option} className="flex items-center space-x-2 p-1 hover:bg-muted/50 rounded cursor-pointer"
                                    onClick={() => {
                                      const current = stacks || [];
                                      const exists = current.includes(option);
                                      const newValue = exists
                                        ? current.filter((s: string) => s !== option)
                                        : [...current, option];
                                      handleTechStackChange(index, newValue);
                                    }}
                                  >
                                    <Checkbox
                                      id={`stack-${index}-${option}`}
                                      checked={stacks?.includes(option)}
                                      className="pointer-events-none data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                                    />
                                    <label
                                      htmlFor={`stack-${index}-${option}`}
                                      className="text-sm cursor-pointer flex-1 pointer-events-none"
                                    >
                                      {option}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                        );
                      }

                      if (!stacks || stacks.length === 0) return <span className="text-muted-foreground">NONE</span>;

                      if (stacks.length === 1) {
                        return <span className="text-muted-foreground">{stacks[0]}</span>;
                      }

                      return (
                        <Popover>
                          <PopoverTrigger asChild>
                            <button className="text-[15px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                              See All <span className="opacity-50">({stacks.length})</span>
                            </button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-2 border-border/10 bg-card shadow-xl" align="start">
                            <div className="flex flex-col gap-1">
                              {stacks.map((s: string) => (
                                <div key={s} className="text-[15px] font-medium px-2 py-1.5 hover:bg-muted rounded-md transition-colors">
                                  {s}
                                </div>
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                      );
                    })() : null}
                  </TableCell>
                  <TableCell className="text-left font-bold px-4">{displayMember.calls}</TableCell>
                  <TableCell className="text-left font-bold px-4">{displayMember.tickets}</TableCell>
                  <TableCell className="w-[50px] px-0">
                    {isEditing ? (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleSaveRow(index)}
                          className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded transition-colors"
                          title="Save"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        </button>
                        <button
                          onClick={() => setEditingRowIndex(null)}
                          className="p-1 text-red-400 hover:bg-red-500/10 rounded transition-colors"
                          title="Cancel"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end pr-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground">
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 bg-popover border border-border text-popover-foreground rounded-xl p-1">
                            <DropdownMenuItem
                              className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg"
                              onClick={() => {
                                if (m?.email) window.location.href = `mailto:${m.email}`;
                              }}
                            >
                              <Mail className="h-3.5 w-3.5 text-blue-500" />
                              <span className="text-[14px] font-medium">Email</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/tickets/create?individual=${encodeURIComponent(m?.name || '')}`}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg py-1.5 px-2 text-[14px] font-medium hover:bg-accent focus:bg-accent"
                              >
                                <Ticket className="h-3.5 w-3.5 text-teal-500" />
                                <span>Ticket</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg"
                              onClick={() => {
                                setEditedMembers([...teamMembers]);
                                setEditingRowIndex(index);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5 text-amber-500" />
                              <span className="text-[14px] font-medium">Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg">
                              <Phone className="h-3.5 w-3.5 text-emerald-500" />
                              <span className="text-[14px] font-medium">Call</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer hover:bg-accent focus:bg-accent gap-2 mb-1 rounded-lg">
                              <BarChart2 className="h-3.5 w-3.5 text-purple-500" />
                              <span className="text-[14px] font-medium">Metrics</span>
                            </DropdownMenuItem>
                            <div className="border-t border-border my-1" />
                            <DropdownMenuItem
                              className="cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10 gap-2 rounded-lg"
                              onClick={() => {
                                if (m.isActive) {
                                  setDeactivationNotes("");
                                  setDeleteConfirmMember({ ...m, index });
                                } else {
                                  handleReactivateMember(m);
                                }
                              }}
                            >
                              {m.isActive ? (
                                <>
                                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                  <span className="text-[14px] font-medium text-red-500">Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-3.5 w-3.5 text-emerald-500" />
                                  <span className="text-[14px] font-medium text-emerald-500">Reactivate</span>
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </div>
      </Card>



      {/* Compliance & Historical Records Archive - Mirrors Firm Info Card UI */}
      {
        teamMembers.some(m => !m.isActive) && (
          <Card className="bg-card border border-border/10 shadow-sm rounded-2xl overflow-hidden mt-6">
            {/* Header Row: Matching Firm Info Card */}
            <div className="px-6 py-3 bg-muted/30 border-b border-border/10 dark:border-white/5">
              <div className="flex w-full justify-between items-center gap-6 text-[14px] font-bold text-foreground uppercase tracking-widest">
                <div className="flex-1 text-left">Full Name</div>
                <div className="flex-1 text-left">Role</div>
                <div className="flex-1 text-left">Deactivation Date</div>
                <div className="flex-[2] text-left shrink-0">Notes</div>
                <div className="w-[50px] shrink-0"></div>
              </div>
            </div>

            {/* Data Rows */}
            <div className="divide-y divide-border/10 dark:divide-white/5">
              {teamMembers.filter(m => !m.isActive).map((m: any, idx: number) => (
                <div key={m.id || idx} className="px-6 py-4 flex w-full justify-between items-center gap-6 hover:bg-muted/5 transition-colors group relative text-[14px] font-bold capitalize tracking-widest">
                  <div className="flex-1 text-left relative flex items-center">
                    <span className="text-red-500">{m.name}</span>
                  </div>
                  <div className="flex-1 text-left">
                    <span className="text-red-500">{m.role}</span>
                  </div>
                  <div className="flex-1 text-left text-red-500 whitespace-nowrap">
                    {m.deactivatedAt ? new Date(m.deactivatedAt).toLocaleDateString() : 'ARCHIVED'}
                  </div>
                  <div className="flex-[2] text-left shrink-0 text-red-500">
                    <p className="italic leading-snug truncate group-hover:block transition-all max-w-md">
                      "{m.deactivationNotes || "Personnel file record maintained for compliance audit."}"
                    </p>
                  </div>
                  <div className="w-[50px] flex justify-end shrink-0">
                    {/* Reactivation removed per user request */}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )
      }

      <CustodianCodesGrid
        key={decoded}
        firmId={(data as any).id}
        initialCustodians={data.custodians || data.tags || []}
        staff={teamMembers.map(m => m.name)}
        refreshTrigger={custodianRefresh}
      />

      {/* MODALS */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="rounded-3xl border border-border bg-card shadow-2xl sm:max-w-[500px]">
          <DialogHeader><DialogTitle className="text-2xl font-bold text-foreground">New Employee</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Full Name</Label>
              <Input placeholder="E.g. James Wilson" className="rounded-xl border-border bg-muted/50 text-foreground placeholder:text-muted-foreground/30 focus:border-border focus:ring-0" value={addForm.name} onChange={e => setAddForm({ ...addForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Title</Label>
              <Select value={addForm.role} onValueChange={v => setAddForm({ ...addForm, role: v })}>
                <SelectTrigger className="rounded-xl border-border bg-muted/50 text-foreground focus:border-border focus:ring-0"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl bg-popover border border-border text-popover-foreground">
                  <SelectItem value="Financial Advisor">Financial Advisor</SelectItem>
                  <SelectItem value="Client Associate">Client Associate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">PIN</Label>
                <Input placeholder="1234" className="rounded-xl border-border bg-muted/50 text-foreground placeholder:text-muted-foreground/30 focus:border-border focus:ring-0" value={addForm.pin} onChange={e => setAddForm({ ...addForm, pin: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">CRD</Label>
                <Input placeholder="1234567" className="rounded-xl border-border bg-muted/50 text-foreground placeholder:text-muted-foreground/30 focus:border-border focus:ring-0" value={addForm.crd} onChange={e => setAddForm({ ...addForm, crd: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Email</Label>
              <Input placeholder="james.w@firm.com" className="rounded-xl border-border bg-muted/50 text-foreground placeholder:text-muted-foreground/30 focus:border-border focus:ring-0" value={addForm.email} onChange={e => setAddForm({ ...addForm, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Phone</Label>
              <Input placeholder="555-0123" className="rounded-xl border-border bg-muted/50 text-foreground placeholder:text-muted-foreground/30 focus:border-border focus:ring-0" value={addForm.phone} onChange={e => setAddForm({ ...addForm, phone: e.target.value })} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => setAddModalOpen(false)}>Discard</Button>
            <Button className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 border border-emerald-500/50 font-bold" onClick={saveNewStaff}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="rounded-3xl border-border/10 bg-background/40 backdrop-blur-xl shadow-2xl border">
          <DialogHeader><DialogTitle className="text-2xl font-bold">Update Profile Access</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Verified Name</Label>
              <Input value={editForm.name} className="rounded-xl border-border/40" onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Business Email Route</Label>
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
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">General Line Phone</Label>
              <Input className="rounded-xl border-border/40" value={editFirmForm.phone} onChange={e => setEditFirmForm({ ...editFirmForm, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground">Administrative Email</Label>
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

      {/* Delete Confirmation Modal */}
      {
        deleteConfirmMember && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
                  <Trash2 className="h-6 w-6 text-red-500" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground mb-1">Deactivate Team Member</h3>
                  <div className="space-y-3">
                    <p className="text-[14px] text-muted-foreground">
                      You are deactivating <span className="font-semibold text-foreground">{deleteConfirmMember.name}</span> for compliance records.
                    </p>

                    <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                      <p className="text-[14px] uppercase font-bold tracking-widest text-muted-foreground mb-1">Deactivation Date</p>
                      <p className="text-[14px] font-medium text-foreground">{new Date().toLocaleDateString()} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground">Compliance Notes</label>
                      <textarea
                        value={deactivationNotes}
                        onChange={(e) => setDeactivationNotes(e.target.value)}
                        placeholder="Reason for deactivation (e.g., Transitioned to new firm, Retirement...)"
                        className="w-full bg-muted/20 border border-border/50 rounded-xl p-3 text-[14px] focus:outline-none focus:ring-1 focus:ring-red-500/30 min-h-[100px] resize-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  onClick={() => {
                    setDeleteConfirmMember(null);
                    setDeactivationNotes("");
                  }}
                  className="px-4 py-2 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleDeleteRow(deleteConfirmMember.index, deactivationNotes);
                    setDeleteConfirmMember(null);
                    setDeactivationNotes("");
                  }}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition-colors shadow-lg shadow-red-500/20"
                >
                  Deactivate Member
                </button>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}

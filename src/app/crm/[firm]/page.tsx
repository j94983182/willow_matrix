
"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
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

function parseAddress(fullAddress: string) {
  if (!fullAddress) {
    return { street: "", city: "", state: "", zip: "" };
  }
  const parts = fullAddress.split(",");
  if (parts.length < 3) {
    // Return the original string in the street field if parsing fails
    return { street: fullAddress, city: "", state: "", zip: "" };
  }
  const [street, city, rest] = parts;
  const stateZip = rest ? rest.trim().split(" ") : ["", ""];
  const state = stateZip[0] || "";
  const zip = stateZip.slice(1).join(" ") || ""; // Join remaining parts for zip

  return {
    street: street.trim(),
    city: city.trim(),
    state: state,
    zip: zip,
  };
}

const generatePin = () => Math.floor(1000 + Math.random() * 9000).toString();
const generateCrd = () => Math.floor(1000000 + Math.random() * 9000000).toString();

const flattenData = (member: any, firmName: string) => ({
  "Firm Name": firmName,
  "Name": member.name,
  "Role": member.role,
  "Email": member.email,
  "Phone": member.phone || "N/A",
  "CRD": member.crd,
  "PIN": member.pin,
  "Tickets": member.tickets,
  "Calls": member.calls
});

export default function FirmProfile() {
  const { firm } = useParams();
  // Reset Modal State
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [resetOption, setResetOption] = useState("unlock");
  const [otpChannel, setOtpChannel] = useState("email");

  // Edit Staff Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Financial Advisor",
    pin: "",
    crd: ""
  });

  const [dbFirmData, setDbFirmData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const openResetModal = (user: any) => {
    setSelectedUser(user);
    setResetModalOpen(true);
    setResetOption("unlock");
  };

  const [editFirmModalOpen, setEditFirmModalOpen] = useState(false);
  const [editFirmForm, setEditFirmForm] = useState({
    name: "",
    phone: "",
    email: "",
    crd: "",
    address: ""
  });

  const openEditFirmModal = () => {
    if (!dbFirmData || !dbFirmData.firmInfo) return;
    const info = dbFirmData.firmInfo;
    setEditFirmForm({
      name: decoded,
      phone: info.phone || "",
      email: info.email || "",
      crd: info.crd || "",
      address: info.address || ""
    });
    setEditFirmModalOpen(true);
  };

  const handleUpdateFirm = async () => {
    if (!dbFirmData || !dbFirmData.id) {
      toast.error("Cannot update this firm (ID not found)");
      return;
    }

    try {
      const { error } = await supabase
        .from('partner_firms')
        .update({
          name: editFirmForm.name,
          phone: editFirmForm.phone,
          email: editFirmForm.email
        })
        .eq('id', dbFirmData.id);

      if (error) throw error;

      toast.success("Firm details updated");

      setDbFirmData({
        ...dbFirmData,
        firmInfo: {
          ...dbFirmData.firmInfo,
          phone: editFirmForm.phone,
          email: editFirmForm.email,
          // Optimistically update others if we support them later
          address: editFirmForm.address,
          crd: editFirmForm.crd
        }
      });
      setEditFirmModalOpen(false);

    } catch (e) {
      console.error("Error updating firm:", e);
      toast.error("Failed to update firm");
    }
  };

  const openEditModal = (member: any) => {
    // Only allow editing if we have a valid Supabase ID (i.e. not static dummy data)
    // or if we decide to implement mock updates for static data.
    // For now, we enable for all but only Supabase updates will persist.

    setEditingStaff(member);
    setEditForm({
      name: member.name,
      email: member.email,
      phone: member.phone || "",
      role: member.role || "Financial Advisor",
      pin: member.pin || "",
      crd: member.crd || ""
    });
    setEditModalOpen(true);
  };

  const handleUpdateStaff = async () => {
    if (!editingStaff) return;

    try {
      // If it has an ID, try to update in Supabase
      if (editingStaff.id) {
        const { error } = await supabase
          .from("firm_staff")
          .update({
            name: editForm.name,
            email: editForm.email,
            phone: editForm.phone,
            role: editForm.role,
            pin: editForm.pin,
            crd: editForm.crd,
            is_advisor: editForm.role === "Financial Advisor"
          })
          .eq("id", editingStaff.id);

        if (error) throw error;

        toast.success("Staff member updated successfully");

        // Optimistic update of local state
        if (dbFirmData && dbFirmData.firm_staff) {
          const updatedStaff = dbFirmData.firm_staff.map((s: any) =>
            s.id === editingStaff.id ? { ...s, ...editForm, is_advisor: editForm.role === "Financial Advisor" } : s
          );

          // Re-derive advisors/associates from updated list
          setDbFirmData({
            ...dbFirmData,
            firm_staff: updatedStaff,
            advisors: updatedStaff.filter((s: any) => s.is_advisor),
            associates: updatedStaff.filter((s: any) => !s.is_advisor)
          });
        }
      } else {
        toast.info("This is a static demo user and cannot be persisted to DB.");
      }
      setEditModalOpen(false);
    } catch (error) {
      console.error("Error updating staff:", error);
      toast.error("Failed to update staff member");
    }
  };

  const handleExport = () => {
    if (!teamMembers || teamMembers.length === 0) {
      toast.error("No data available to export");
      return;
    }

    const exportData = teamMembers.map(m => flattenData(m, decoded));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Firm Staff");

    // Generate buffer
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

    // Save file
    const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    saveAs(dataBlob, `${decoded.replace(/ /g, '_')}_Staff_Export.xlsx`);

    toast.success("Export downloaded successfully");
  };

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Financial Advisor",
    pin: "",
    crd: ""
  });

  const openAddModal = () => {
    setAddForm({
      name: "",
      email: "",
      phone: "",
      role: "Financial Advisor",
      pin: generatePin(),
      crd: generateCrd()
    });
    setAddModalOpen(true);
  };

  // Revised Add Handler




  // Revised Add Handler
  const saveNewStaff = async () => {
    try {
      // We need the firm ID. 
      // Since `dbFirmData` structure is custom, we need to ensure we capture the ID.
      // In the fetch logic below, `data` has the ID. 
      // We will update the `setDbFirmData` call to include `id: data.id`.

      // Let's assume `dbFirmData.id` is available (we will add it in the next chunk).
      const firmId = dbFirmData?.id;

      if (!firmId) {
        toast.error("Cannot add staff to this firm (ID not found).");
        return;
      }

      const newStaff = {
        firm_id: firmId,
        name: addForm.name,
        email: addForm.email,
        phone: addForm.phone,
        role: addForm.role,
        pin: addForm.pin,
        crd: addForm.crd,
        is_advisor: addForm.role === "Financial Advisor"
      };

      const { data, error } = await supabase
        .from('firm_staff')
        .insert([newStaff])
        .select()
        .single();

      if (error) throw error;

      toast.success("Client added successfully");

      // Optimistic update
      if (dbFirmData && dbFirmData.firm_staff) {
        const updatedStaff = [...dbFirmData.firm_staff, data];

        setDbFirmData({
          ...dbFirmData,
          firm_staff: updatedStaff,
          advisors: updatedStaff.filter((s: any) => s.is_advisor),
          associates: updatedStaff.filter((s: any) => !s.is_advisor)
        });
      }

      setAddModalOpen(false);

    } catch (error) {
      console.error("Error adding staff:", error);
      toast.error("Failed to add client");
    }
  };

  const decoded = decodeURIComponent(firm as string);
  const staticData = firmDetails[decoded as keyof typeof firmDetails];

  useEffect(() => {
    if (staticData) {
      setLoading(false);
      return;
    }

    // Fetch from Supabase if not in static data
    const fetchFirm = async () => {
      try {
        const { data, error } = await supabase
          .from('partner_firms')
          .select('*, firm_staff(*)')
          .eq('name', decoded)
          .single();

        console.log("Fetched firm data:", data);

        if (data) {
          // Use DB staff if available, otherwise fallback to generator (optional, but good for safety)
          let advisors, associates;

          if (data.firm_staff && data.firm_staff.length > 0) {
            advisors = data.firm_staff.filter((s: any) => s.is_advisor);
            associates = data.firm_staff.filter((s: any) => !s.is_advisor);
          } else {
            const clients = generateClients(data);
            advisors = clients.filter(c => c.isAdvisor);
            associates = clients.filter(c => !c.isAdvisor);
          }

          setDbFirmData({
            id: data.id, // Capture ID for adding new staff
            firmInfo: {
              crd: (100000 + getConsistentIndex(data.name) % 900000).toString(),
              phone: data.phone,
              email: data.email,
              address: "101 Market St, San Francisco, CA 94105", // Default dummy address
              ip: data.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 3)
            },
            tags: data.tags || [],
            custodians: data.tags || [],
            codes: {},
            advisors: advisors,
            associates: associates
          });
        }
      } catch (e) {
        console.error("Error fetching firm details:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchFirm();
  }, [decoded, staticData]);

  const data = staticData || dbFirmData;

  if (loading) {
    return (
      <div className="h-[50vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-foreground p-6 md:p-10">
        <h1 className="text-3xl font-bold mb-4">Firm Not Found</h1>
        <p className="text-muted-foreground">No dummy data exists for this firm yet.</p>
      </div>
    );
  }

  const teamMembers = [
    ...(data.advisors || []).map((a: any, index: number) => ({
      ...a,
      role: "Financial Advisor",
      isAdvisor: true,
      tickets: "5",
      calls: "3",
      crd: a.crd || generateCrd(),
      pin: a.pin || generatePin(),
    })),
    ...(data.associates || []).map((a: any, index: number) => ({
      ...a,
      role: a.role || "Client Associate",
      isAdvisor: false,
      tickets: "12",
      calls: "8",
      crd: "-",
      pin: a.pin || generatePin(),
    }))
  ];


  return (
    <div className="text-foreground p-6 md:p-10 space-y-6">
      <div className="mb-10 flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold">{decoded}</h1>
          {data.tags && data.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {data.tags.map((tag: string) => (
                <span
                  key={tag}
                  className={cn(
                    'px-3 py-1 rounded-full text-sm font-medium border',
                    tagColors[tag] || 'bg-muted border-border'
                  )}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2 mt-2">
          <Button
            onClick={handleExport}
            variant="outline"
            className="p-4 rounded-xl bg-card border border-border hover:bg-accent transition font-medium whitespace-nowrap h-auto"
            title="Export to CSV"
          >
            <Download className="h-5 w-5" />
          </Button>
          <Button onClick={openAddModal}>
            + Add Client
          </Button>
        </div>
      </div>


      {/* Firm */}
      <div className="bg-card p-6 rounded-2xl border border-border mt-1">
        <div className="grid grid-cols-8 font-semibold text-muted-foreground pb-3 border-b border-border">
          <div>CRD</div>
          <div>Phone</div>
          <div>Street</div>
          <div>City</div>
          <div>State</div>
          <div>Zip</div>
          <div>Email</div>
          <div className="text-right">Action</div>
        </div>
        <div className="grid grid-cols-8 py-3 items-center">
          <div>{data.firmInfo.crd}</div>
          <div>{data.firmInfo.phone}</div>
          {(() => {
            const { street, city, state, zip } = parseAddress(data.firmInfo.address ?? "");
            return (
              <>
                <div className="pr-4">{street}</div>
                <div>{city}</div>
                <div>{state}</div>
                <div>{zip}</div>
              </>
            );
          })()}


          <div className="truncate pr-2">{data.firmInfo.email}</div>
          <div className="text-right">
            <Button
              variant="ghost"
              size="sm"
              onClick={openEditFirmModal}
              className="h-8 px-2 text-white hover:text-zinc-300 hover:bg-white/10"
            >
              Edit
            </Button>
          </div>
        </div>
      </div>

      <Card className="mt-6">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>PIN</TableHead>
                <TableHead>CRD</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Tickets</TableHead>
                <TableHead className="text-right">Calls</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {teamMembers.map((member: any) => (
                <TableRow key={member.pin || member.email} className="hover:bg-transparent">
                  <TableCell className="font-semibold">{member.name}</TableCell>
                  <TableCell>{member.role}</TableCell>
                  <TableCell>{member.pin}</TableCell>
                  <TableCell>{member.crd}</TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell className="text-right">
                    {member.tickets}
                  </TableCell>
                  <TableCell className="text-right">
                    {member.calls}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(member)}
                      className="ml-2 border-primary/20 hover:bg-primary/10 hover:text-primary transition-colors"
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>


      <CrmFooterSection
        firm={data}
        custodians={data?.custodians || []}
      />

      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="sm:max-w-[425px] border border-border/40 shadow-2xl text-foreground">
          <DialogHeader>
            <DialogTitle>Reset Options</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <RadioGroup value={resetOption} onValueChange={setResetOption} className="grid gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="unlock" id="unlock" />
                <Label htmlFor="unlock">Unlock</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="reset-password" id="reset-password" />
                <Label htmlFor="reset-password">Reset Password</Label>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="send-otp" id="send-otp" />
                  <Label htmlFor="send-otp">Send OTP</Label>
                </div>
                {resetOption === "send-otp" && (
                  <div className="ml-6 flex flex-col gap-2 mt-1 animate-in fade-in slide-in-from-top-1 pl-1 border-l-2 border-border/50">
                    <RadioGroup value={otpChannel} onValueChange={setOtpChannel} className="gap-2">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="email" id="otp-email" className="h-3.5 w-3.5" />
                        <Label htmlFor="otp-email" className="text-sm font-normal text-muted-foreground">Email ({selectedUser?.email})</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="phone" id="otp-phone" className="h-3.5 w-3.5" />
                        <Label htmlFor="otp-phone" className="text-sm font-normal text-muted-foreground">Phone ({selectedUser?.phone})</Label>
                      </div>
                    </RadioGroup>
                  </div>
                )}
              </div>
            </RadioGroup>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Staff Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-[500px] border border-border/40 shadow-2xl text-foreground">
          <DialogHeader>
            <DialogTitle>Edit Staff Member</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Name</Label>
              <Input
                id="name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">Email</Label>
              <Input
                id="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="phone" className="text-right">Phone</Label>
              <Input
                id="phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="role" className="text-right">Role</Label>
              <Select
                value={editForm.role}
                onValueChange={(val) => setEditForm({ ...editForm, role: val })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Financial Advisor">Financial Advisor</SelectItem>
                  <SelectItem value="Client Associate">Client Associate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="crd" className="text-right">CRD</Label>
              <Input
                id="crd"
                value={editForm.crd}
                onChange={(e) => setEditForm({ ...editForm, crd: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="pin" className="text-right">PIN</Label>
              <Input
                id="pin"
                value={editForm.pin}
                onChange={(e) => setEditForm({ ...editForm, pin: e.target.value })}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModalOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateStaff}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Firm Modal */}
      <Dialog open={editFirmModalOpen} onOpenChange={setEditFirmModalOpen}>
        <DialogContent className="sm:max-w-[500px] border border-border/40 shadow-2xl text-foreground">
          <DialogHeader>
            <DialogTitle>Edit Firm Details</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="firm-name" className="text-right">Name</Label>
              <Input
                id="firm-name"
                value={editFirmForm.name}
                // Allow editing name if needed? Or read-only? 
                // Usually firm name change is rare, but let's allow it.
                onChange={(e) => setEditFirmForm({ ...editFirmForm, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="firm-phone" className="text-right">Phone</Label>
              <Input
                id="firm-phone"
                value={editFirmForm.phone}
                onChange={(e) => setEditFirmForm({ ...editFirmForm, phone: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="firm-email" className="text-right">Email</Label>
              <Input
                id="firm-email"
                value={editFirmForm.email}
                onChange={(e) => setEditFirmForm({ ...editFirmForm, email: e.target.value })}
                className="col-span-3"
              />
            </div>
            {/* Note: Address and CRD might not be in DB yet, 
                 so these inputs might not persist to DB unless columns exist.
                 Visual only for now if columns missing. */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="firm-address" className="text-right">Address</Label>
              <Input
                id="firm-address"
                value={editFirmForm.address}
                onChange={(e) => setEditFirmForm({ ...editFirmForm, address: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="firm-crd" className="text-right">CRD</Label>
              <Input
                id="firm-crd"
                value={editFirmForm.crd}
                onChange={(e) => setEditFirmForm({ ...editFirmForm, crd: e.target.value })}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditFirmModalOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateFirm}>Save Firm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Client Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-[500px] border border-border/40 shadow-2xl text-foreground">
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-name" className="text-right">Name</Label>
              <Input
                id="add-name"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-email" className="text-right">Email</Label>
              <Input
                id="add-email"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-phone" className="text-right">Phone</Label>
              <Input
                id="add-phone"
                value={addForm.phone}
                onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-role" className="text-right">Role</Label>
              <Select
                value={addForm.role}
                onValueChange={(val) => setAddForm({ ...addForm, role: val })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Financial Advisor">Financial Advisor</SelectItem>
                  <SelectItem value="Client Associate">Client Associate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-crd" className="text-right">CRD</Label>
              <Input
                id="add-crd"
                value={addForm.crd}
                onChange={(e) => setAddForm({ ...addForm, crd: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-pin" className="text-right">PIN</Label>
              <Input
                id="add-pin"
                value={addForm.pin}
                onChange={(e) => setAddForm({ ...addForm, pin: e.target.value })}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>Cancel</Button>
            <Button onClick={saveNewStaff}>Add Client</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div >
  );
}

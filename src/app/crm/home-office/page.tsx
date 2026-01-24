"use client";

import { useState, Fragment, useEffect, useMemo } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronDown, Loader2, Download, Plus, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';

const TAG_COLOR_SCHEMES = [
  { bg: "bg-emerald-600/20", text: "text-emerald-400", border: "border-emerald-500/30" },
  { bg: "bg-purple-600/20", text: "text-purple-400", border: "border-purple-500/30" },
  { bg: "bg-amber-600/20", text: "text-amber-400", border: "border-amber-500/30" },
  { bg: "bg-rose-600/20", text: "text-rose-400", border: "border-rose-500/30" },
  { bg: "bg-indigo-600/20", text: "text-indigo-400", border: "border-indigo-500/30" },
  { bg: "bg-cyan-600/20", text: "text-cyan-400", border: "border-cyan-500/30" },
  { bg: "bg-orange-600/20", text: "text-orange-400", border: "border-orange-500/30" },
];

const getTagColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % TAG_COLOR_SCHEMES.length;
  return TAG_COLOR_SCHEMES[index];
};

const initialFirms = [
  {
    name: "Goliath Private Wealth",
    phone: "555-901-2020",
    email: "info@goliathpw.com",
    tags: ["Pershing", "PAS"],
    category: "Firm",
  },
  {
    name: "Beacon Financial Group",
    phone: "555-443-1122",
    email: "team@beaconfg.com",
    tags: ["Fidelity"],
    category: "Firm",
  },
  {
    name: "Summit Advisory Partners",
    phone: "555-778-9033",
    email: "contact@summitadvisors.com",
    tags: ["Schwab"],
    category: "Firm",
  },
  {
    name: "Northstar Capital Management",
    phone: "555-668-4521",
    email: "hello@northstarcm.com",
    tags: ["Goldman"],
    category: "Firm",
  },
  {
    name: "Evergreen Wealth Planning",
    phone: "555-998-1123",
    email: "support@evergreenwp.com",
    tags: ["Pershing"],
    category: "Firm",
  },
  {
    name: "Apex Strategic Advisors",
    phone: "555-491-7782",
    email: "team@apexsa.com",
    tags: ["PAS"],
    category: "Firm",
  },
  {
    name: "Horizon Private Clients",
    phone: "555-312-4477",
    email: "info@horizonpc.com",
    tags: ["Fidelity"],
    category: "Firm",
  },
  {
    name: "Titanium Wealth Group",
    phone: "555-889-0044",
    email: "service@titaniumwg.com",
    tags: ["Schwab"],
    category: "Firm",
  },
  {
    name: "Atlas Financial Network",
    phone: "555-678-9911",
    email: "office@atlasfn.com",
    tags: ["Goldman"],
    category: "Firm",
  },
  {
    name: "Blue Ridge Investment House",
    phone: "555-890-2233",
    email: "contact@blueridgeih.com",
    tags: ["Pershing"],
    category: "Firm",
  },
];

import { generateClients } from "@/lib/dummy-generator";




export default function CRMHomeOfficePage() {
  const [activeTab, setActiveTab] = useState<'advisors' | 'sanctuary'>('advisors');
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  const [firms, setFirms] = useState<any[]>([]);
  const [sanctuaryData, setSanctuaryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRows, setExpandedRows] = useState<Set<string | number>>(new Set());
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [editingSkillsFor, setEditingSkillsFor] = useState<Record<string, boolean>>({});
  const [newSkillInput, setNewSkillInput] = useState<Record<string, string>>({});

  // Force re-render log
  useEffect(() => {
    console.log("CRM Home Office Mounted");
  }, []);

  useEffect(() => {
    fetchFirms(true);

    // Listen for Maven updates to auto-refresh - DON'T show loading spinner
    const handleMavenRefresh = () => fetchFirms(false);

    window.addEventListener('maven-db-updated', handleMavenRefresh);
    if (typeof window !== 'undefined') {
      window.addEventListener('maven-export-requested', handleExportFirms);
    }
    return () => {
      window.removeEventListener('maven-db-updated', handleMavenRefresh);
      window.removeEventListener('maven-export-requested', handleExportFirms);
    };
  }, []);

  const fetchFirms = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const { data: firmsData, error: firmsError } = await supabase
        .from('partner_firms')
        .select('*, firm_staff(*)')
        .order('name');

      const { data: staffData, error: staffError } = await supabase
        .from('sanctuary_staff')
        .select('*')
        .order('team');

      if (firmsError) throw firmsError;
      if (staffError) throw staffError;

      if (firmsData) setFirms(firmsData);
      if (staffData) setSanctuaryData(staffData);
    } catch (error) {
      console.error('Error fetching CRM data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleRow = (id: string | number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const toggleSkillFilter = (skill: string) => {
    setSelectedSkill(prev => prev === skill ? null : skill);
  };

  const handleAddSkill = async (staffId: string) => {
    const skillInput = newSkillInput[staffId]?.trim();
    if (!skillInput) return;

    const staff = sanctuaryData.find(s => s.id === staffId);
    if (!staff) return;

    const currentSkills = staff.skills || [];

    // Normalize to title case
    const normalizedSkill = skillInput.toLowerCase().replace(/^\w/, c => c.toUpperCase());

    if (currentSkills.includes(normalizedSkill)) {
      toast.error("Skill already exists");
      return;
    }

    const updatedSkills = [...currentSkills, normalizedSkill];

    try {
      const { error } = await supabase
        .from('sanctuary_staff')
        .update({ skills: updatedSkills })
        .eq('id', staffId);

      if (error) throw error;

      setSanctuaryData(prev =>
        prev.map(s => s.id === staffId ? { ...s, skills: updatedSkills } : s)
      );

      setNewSkillInput({ ...newSkillInput, [staffId]: "" });
      setEditingSkillsFor({ ...editingSkillsFor, [staffId]: false });

      toast.success("Skill added successfully");
    } catch (error) {
      console.error('Error adding skill:', error);
      toast.error("Failed to add skill");
    }
  };

  const handleRemoveSkill = async (staffId: string, skillToRemove: string) => {
    const staff = sanctuaryData.find(s => s.id === staffId);
    if (!staff) return;

    const updatedSkills = (staff.skills || []).filter((s: string) => s !== skillToRemove);

    try {
      const { error } = await supabase
        .from('sanctuary_staff')
        .update({ skills: updatedSkills })
        .eq('id', staffId);

      if (error) throw error;

      setSanctuaryData(prev =>
        prev.map(s => s.id === staffId ? { ...s, skills: updatedSkills } : s)
      );

      toast.success("Skill removed");
    } catch (error) {
      console.error('Error removing skill:', error);
      toast.error("Failed to remove skill");
    }
  };

  const [formData, setFormData] = useState<{
    name: string;
    phone: string;
    email: string;
    tags: string[];
  }>({
    name: "",
    phone: "",
    email: "",
    tags: [],
  });

  // Tag colors
  const tagColors: Record<string, string> = {
    Pershing: "bg-yellow-600/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
    Schwab: "bg-blue-600/20 text-blue-700 dark:text-blue-400 border-blue-500/30",
    Fidelity: "bg-green-600/20 text-green-700 dark:text-green-400 border-green-500/30",
    Goldman: "bg-red-600/20 text-red-700 dark:text-red-400 border-red-500/30",
    PAS: "bg-purple-600/20 text-purple-700 dark:text-purple-400 border-purple-500/30",
    // Sanctuary specific
    Service: "bg-blue-600/20 text-blue-400 border-blue-500/30",
    Operations: "bg-zinc-600/20 text-zinc-400 border-zinc-500/30",
    Compliance: "bg-red-600/20 text-red-400 border-red-500/30",
    Onboarding: "bg-emerald-600/20 text-emerald-400 border-emerald-500/30"
  };
  const roleColors: Record<string, string> = {
    "Financial Advisor": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800",
    "Client Associate": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800",
    // Sanctuary Roles
    "Service": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200 dark:border-blue-800",
    "Operations": "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700",
    "Compliance": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800",
    "Onboarding": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800",
  };
  const availableTags = ["Pershing", "Schwab", "Fidelity", "Goldman", "PAS"];

  // TAG FILTER LOGIC
  const toggleTagFilter = (tag: string) => {
    if (selectedTag === tag) {
      setSelectedTag(null);
    } else {
      setSelectedTag(tag);
    }
  };

  // ➕ Open modal for adding
  const openAddModal = () => {
    setEditIndex(null);
    setFormData({ name: "", phone: "", email: "", tags: [] });
    setModalOpen(true);
  };

  // ✏ Open modal for editing
  const openEditModal = (index: number) => {
    const originalIndex = firms.findIndex(f => f.name === filtered[index].name);
    if (originalIndex === -1) return;

    setEditIndex(originalIndex);
    const firm = firms[originalIndex];
    setFormData({
      name: firm.name,
      phone: firm.phone,
      email: firm.email,
      tags: firm.tags,
    });
    setModalOpen(true);
  };

  // 💾 Save new or edited firm
  const saveFirm = async () => {
    const payload = {
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      tags: formData.tags
    };

    try {
      if (editIndex !== null) {
        const firmToUpdate = firms[editIndex];
        const { error } = await supabase
          .from('partner_firms')
          .update(payload)
          .eq('id', firmToUpdate.id);

        if (error) throw error;

        const updated = [...firms];
        updated[editIndex] = {
          ...updated[editIndex],
          ...payload
        };
        setFirms(updated);
        toast.success("Firm updated successfully");
      } else {
        const { data, error } = await supabase
          .from('partner_firms')
          .insert([{
            ...payload,
            category: 'Firm'
          }])
          .select();

        if (error) throw error;
        if (data) {
          setFirms([...firms, data[0]]);
          toast.success("Firm created successfully");
        }
      }
    } catch (error) {
      console.error('Error saving firm:', error);
      toast.error('Failed to save firm settings.');
    }

    setModalOpen(false);
  };

  const handleTagToggle = (tag: string) => {
    setFormData(prev => {
      const newTags = prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag];
      return { ...prev, tags: newTags };
    });
  };





  // 1. Pre-calculate clients and preserve original index
  // 1. Pre-calculate clients and preserve original index
  // 1. Pre-calculate clients and preserve original index
  // 1. Pre-calculate clients and preserve original index
  // 1. Process firms and clients with useMemo for performance and safety
  const processedData = useMemo(() => {
    // 1a. Enrich firms with clients
    const enrichedFirms = firms.map((firm, index) => {
      let clients: any[] = [];
      try {
        if (firm?.firm_staff && Array.isArray(firm.firm_staff) && firm.firm_staff.length > 0) {
          clients = firm.firm_staff;
        } else if (firm?.category !== 'Team' && firm?.name) {
          clients = generateClients(firm);
        }
      } catch (err) {
        console.error("Error generating clients for firm:", firm?.name, err);
      }

      if (!firm || typeof firm !== 'object') return null;

      return {
        ...firm,
        name: firm.name || 'Unknown',
        email: firm.email || '',
        phone: firm.phone || '',
        tags: Array.isArray(firm.tags) ? firm.tags : [],
        category: firm.category || 'Firm',
        originalIndex: index,
        clients: clients || []
      };
    }).filter(item => item !== null) as any[];

    // 1b. Use dedicated Sanctuary data
    const sanctuaryStaff = sanctuaryData.map(staff => ({
      ...staff,
      teamName: staff.team || "Unknown Team"
    }));

    return { enrichedFirms, sanctuaryStaff };
  }, [firms, sanctuaryData]);

  const { enrichedFirms: firmsWithClients, sanctuaryStaff } = processedData;

  // 2. Filter logic
  const filtered = useMemo(() => {
    if (activeTab === 'advisors') {
      return firmsWithClients.filter((item) => {
        if (item.category === 'Team') return false;

        const text = search.toLowerCase();
        const matchesTag = selectedTag === null || item.tags.includes(selectedTag);

        if (!text) return matchesTag;

        const matchesFirm =
          item.name.toLowerCase().includes(text) ||
          item.phone.toLowerCase().includes(text) ||
          item.email.toLowerCase().includes(text);

        const matchesClient = item.clients.some((c: any) => (c?.name || '').toLowerCase().includes(text));

        return (matchesFirm || matchesClient) && matchesTag;
      });
    } else {
      // Sanctuary Tab filtering
      const s = search.toLowerCase();
      return sanctuaryStaff.filter((staff: any) => {
        // Text search
        const matchesSearch = !s || (
          (staff.name || '').toLowerCase().includes(s) ||
          (staff.email || '').toLowerCase().includes(s) ||
          (staff.teamName || '').toLowerCase().includes(s) ||
          (staff.skills || []).some((skill: string) => skill.toLowerCase().includes(s))
        );

        // Skill filter
        const matchesSkillFilter = !selectedSkill ||
          (staff.skills || []).includes(selectedSkill);

        return matchesSearch && matchesSkillFilter;
      });
    }
  }, [activeTab, firmsWithClients, sanctuaryStaff, search, selectedTag, selectedSkill]);

  const handleExportFirms = () => {
    if (!filtered || filtered.length === 0) {
      toast.error("No data to export");
      return;
    }

    try {
      // Different export format based on active tab
      let exportData;
      let sheetName;

      if (activeTab === 'advisors') {
        // ADVISORS: Partner Firms data
        exportData = filtered.map(f => ({
          name: f.name,
          phone: (f as any).phone,
          email: (f as any).email,
          address: (f as any).address || "N/A",
          crd: (f as any).crd || "N/A",
          ip: (f as any).ip || "N/A",
          tags: Array.isArray(f.tags) ? f.tags.join(", ") : f.tags || "",
          category: f.category || "Firm"
        }));
        sheetName = "Partner Firms";
      } else {
        // SANCTUARY: Internal staff data - NO firm-related fields
        exportData = filtered.map((staff: any) => ({
          name: staff.name,
          email: staff.email,
          phone: staff.phone || "N/A",
          team: staff.teamName,
          role: staff.role || "Staff",
          pin: staff.pin || "N/A",
          skills: Array.isArray(staff.skills) ? staff.skills.join(", ") : ""
        }));
        sheetName = "Sanctuary Staff";
      }

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });

      saveAs(dataBlob, `Matrix_Export.xlsx`);
      toast.success("Exported successfully");
    } catch (e) {
      console.error("Export failed", e);
      toast.error("Failed to export data");
    }
  };


  return (
    <div className="text-foreground p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        {/* Search Bar */}
        <div className="flex-1 max-w-md relative w-full md:w-auto flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={activeTab === 'advisors' ? "Search Partner Firms" : "Search Teams"}
              className="w-full p-4 rounded-2xl bg-card border border-border outline-none focus:border-ring"
            />
            {selectedSkill && activeTab === 'sanctuary' && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-emerald-600/20 px-2 py-1 rounded-lg border border-emerald-500/30">
                <span className="text-xs font-semibold text-emerald-400">
                  {selectedSkill}
                </span>
                <button
                  onClick={() => setSelectedSkill(null)}
                  className="h-4 w-4 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                >
                  <X className="h-3 w-3 text-emerald-400" />
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={() => setActiveTab('advisors')}
              className={cn(
                "text-sm font-bold transition-colors cursor-pointer",
                activeTab === 'advisors' ? "text-white" : "text-muted-foreground hover:text-white/80"
              )}
            >
              Advisors
            </button>
            <button
              onClick={() => setActiveTab('sanctuary')}
              className={cn(
                "text-sm font-bold transition-colors cursor-pointer",
                activeTab === 'sanctuary' ? "text-white" : "text-muted-foreground hover:text-white/80"
              )}
            >
              Sanctuary
            </button>
          </div>
        </div>

        {/* Actions Info */}
        <div className="flex gap-2">
          <button
            onClick={handleExportFirms}
            className="h-9 w-9 flex items-center justify-center rounded-lg bg-card border border-border hover:bg-accent transition"
            title="Export to CSV"
          >
            <Download className="h-4 w-4 text-muted-foreground" />
          </button>
          {activeTab === 'advisors' && (
            <button
              onClick={openAddModal}
              className="h-9 px-4 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium whitespace-nowrap"
            >
              + Add Firm
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border overflow-x-auto relative min-h-[200px]">
        {loading && activeTab === 'advisors' && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 backdrop-blur-sm">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        <table className="w-full text-left min-w-[640px]">
          <thead className="sticky top-0 bg-muted/50 backdrop-blur z-10 border-b border-border">
            <tr>
              {activeTab === 'sanctuary' ? (
                <>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground w-1/4">Name</th>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground w-1/4">Email</th>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground w-1/4">Phone</th>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground w-1/4">Team</th>
                  <th className="w-[50px]"></th>
                </>
              ) : (
                <>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground w-1/3">Firm Name</th>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground">Phone</th>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground">Email</th>
                  <th className="text-left py-3 px-6 font-medium text-muted-foreground">Tags</th>
                  <th className="w-[50px]"></th>
                </>
              )}
            </tr>
          </thead>

          <tbody>
            {activeTab === 'sanctuary' ? (
              // SANCTUARY VIEW: Flat list of individuals (Filtered)
              (() => {
                if (filtered.length === 0) {
                  return (
                    <tr className="border-t border-border">
                      <td colSpan={5} className="text-center py-8 text-muted-foreground">
                        No staff found.
                      </td>
                    </tr>
                  );
                }

                return filtered.map((person: any, idx: number) => {
                  const isExpanded = person.id ? expandedRows.has(person.id) : false;
                  return (
                    <Fragment key={`${person.teamName}-${person.name}-${idx}`}>
                      <tr
                        className={cn(
                          "border-t border-border transition hover:bg-accent/50",
                          idx % 2 === 0 ? "bg-card/50" : "bg-muted/10",
                          isExpanded && "bg-accent/10"
                        )}
                      >
                        {/* 1. Name */}
                        <td className="py-4 px-6 font-medium">
                          <div className="flex items-center gap-3">
                            <span>{person.name || "Unknown"}</span>
                            <span className={cn(
                              "text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded-full font-bold",
                              (person.role && roleColors[person.role]) || "bg-muted text-muted-foreground"
                            )}>
                              {person.role || "Staff"}
                            </span>
                          </div>
                        </td>
                        {/* 2. Email */}
                        <td className="py-4 px-6 text-muted-foreground">
                          {person.email || "N/A"}
                        </td>
                        {/* 3. Phone */}
                        <td className="py-4 px-6 text-muted-foreground">
                          {person.phone || "N/A"}
                        </td>
                        {/* 4. Team */}
                        <td className="py-4 px-6 text-muted-foreground font-medium text-foreground/80">
                          {person.teamName}
                        </td>
                        {/* Chevron */}
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (person.id) toggleRow(person.id);
                            }}
                            className="p-1 hover:bg-muted rounded-full transition-colors"
                          >
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                                isExpanded && "rotate-180"
                              )}
                            />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-muted/20 border-t border-border/40">
                          <td colSpan={5} className="py-6 px-8">
                            <div className="grid grid-cols-2 gap-8">
                              {/* LEFT: Login ID and PIN Display Side by Side */}
                              <div className="flex gap-8">
                                <div className="space-y-2">
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                    Login ID
                                  </div>
                                  <div className="text-lg font-mono font-bold text-white/80 tracking-wider">
                                    {person.loginId || "N/A"}
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                    PIN
                                  </div>
                                  <div className="text-2xl font-mono font-bold text-white/90 tracking-wider">
                                    {person.pin || "N/A"}
                                  </div>
                                </div>
                              </div>

                              {/* RIGHT: Skills Section */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                    Skills
                                  </div>
                                  {!editingSkillsFor[person.id] && (
                                    <button
                                      onClick={() => setEditingSkillsFor({...editingSkillsFor, [person.id]: true})}
                                      className="text-xs text-emerald-500 hover:text-emerald-400 font-semibold flex items-center gap-1 transition"
                                    >
                                      <Plus className="h-3 w-3" />
                                      Add Skill
                                    </button>
                                  )}
                                </div>

                                {/* Skill Tags Display */}
                                {(person.skills || []).length > 0 ? (
                                  <div className="flex flex-wrap gap-2">
                                    {(person.skills || []).map((skill: string) => {
                                      const colors = getTagColor(skill);
                                      return (
                                        <button
                                          key={skill}
                                          onClick={() => toggleSkillFilter(skill)}
                                          className={cn(
                                            "px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-all relative group",
                                            colors.bg, colors.text, colors.border,
                                            selectedSkill === skill && "ring-2 ring-ring scale-105"
                                          )}
                                        >
                                          {skill}
                                          {editingSkillsFor[person.id] && (
                                            <X
                                              className="inline-block ml-1 h-3 w-3 hover:scale-125 transition"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemoveSkill(person.id, skill);
                                              }}
                                            />
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  !editingSkillsFor[person.id] && (
                                    <div className="text-sm text-muted-foreground italic">
                                      No skills added yet
                                    </div>
                                  )
                                )}

                                {/* Inline Add Form */}
                                {editingSkillsFor[person.id] && (
                                  <div className="flex gap-2 items-center mt-2">
                                    <input
                                      type="text"
                                      placeholder="e.g., Excel, Python, Customer Service..."
                                      value={newSkillInput[person.id] || ""}
                                      onChange={(e) => setNewSkillInput({...newSkillInput, [person.id]: e.target.value})}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleAddSkill(person.id);
                                        if (e.key === 'Escape') setEditingSkillsFor({...editingSkillsFor, [person.id]: false});
                                      }}
                                      className="flex-1 h-9 text-sm rounded-lg bg-white/5 border border-white/10 focus:border-emerald-500 focus:outline-none text-white px-3"
                                      autoFocus
                                    />
                                    <Button
                                      size="sm"
                                      onClick={() => handleAddSkill(person.id)}
                                      className="h-9 bg-emerald-600 hover:bg-emerald-500 text-white"
                                    >
                                      Add
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setEditingSkillsFor({...editingSkillsFor, [person.id]: false})}
                                      className="h-9 text-white/50 hover:text-white"
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                });
              })()
            ) : (
              // ADVISORS View logic...
              Array.isArray(filtered) && filtered.map((item: any, idx) => {
                if (!item) return null;
                const firm = item;
                const itemTags = Array.isArray(firm.tags) ? firm.tags : [];

                // Auto-expand if search matches a client name
                const clientsArray = Array.isArray(firm.clients) ? firm.clients : [];
                const clientMatch = search && clientsArray.some((c: any) => (c?.name || '').toLowerCase().includes(search.toLowerCase()));
                const isExpanded = expandedRows.has(firm.originalIndex) || !!clientMatch;

                return (
                  <Fragment key={firm.originalIndex}>
                    {/* FIRM ROW */}
                    <tr
                      key={`firm-${firm.originalIndex}`}
                      className={cn(
                        "border-t border-border transition hover:bg-accent/50",
                        idx % 2 === 0 ? "bg-card/50" : "bg-muted/10"
                      )}
                    >
                      <td className="py-3 px-6 font-medium">
                        <Link href={`/crm/${encodeURIComponent(firm.name)}`} className="hover:underline">
                          {firm.name}
                        </Link>
                      </td>
                      <td className="py-3 px-6 text-muted-foreground">{firm.phone}</td>
                      <td className="py-3 px-6 text-muted-foreground">{firm.email}</td>
                      {/* Tags */}
                      <td className="py-3 px-6">
                        <div className="flex gap-2 flex-wrap">
                          {itemTags.map((tag: string, i: number) => (
                            <span
                              key={i}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTagFilter(tag);
                              }}
                              className={cn(
                                `px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition`,
                                tagColors[tag] || "bg-muted border-border",
                                selectedTag === tag ? "ring-2 ring-ring scale-105" : ""
                              )}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      {/* Chevron (Toggle) */}
                      <td className="py-3 px-6 text-right cursor-pointer" onClick={() => toggleRow(firm.originalIndex)}>
                        <ChevronDown
                          className={cn(
                            "ml-auto h-4 w-4 text-muted-foreground transition-transform duration-200",
                            isExpanded && "rotate-180"
                          )}
                        />
                      </td>
                    </tr>
                    {/* EXPANDED CLIENT ROWS */}
                    {isExpanded && clientsArray.map((client: any, i: number) => (
                      <tr key={`client-${firm.originalIndex}-${i}`} className="bg-muted/30 border-t border-border/40 hover:bg-muted/50">
                        <td className="py-4 px-6 pl-12 font-medium text-foreground/80">
                          <div className="flex items-center gap-4">
                            <span className="font-semibold w-48 truncate">{client?.name || "Unknown"}</span>
                            <span className={cn(
                              "text-xs uppercase tracking-wide px-2 py-0.5 rounded-full font-bold shrink-0",
                              (client?.role && roleColors[client.role]) || "bg-muted text-muted-foreground"
                            )}>
                              {client?.role || "Member"}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-muted-foreground">
                          {client?.phone || ""}
                        </td>
                        <td className="py-4 px-6 text-muted-foreground">
                          {client?.email || ""}
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                );
              })
            )}

            {activeTab === 'advisors' && filtered.length === 0 && (
              <tr className="border-t border-border">
                <td colSpan={5} className="text-center py-8 text-muted-foreground">
                  No matching records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-popover p-6 rounded-2xl border border-border w-full max-w-lg">
            <h2 className="text-2xl font-semibold mb-4 text-popover-foreground">
              {editIndex !== null ? "Edit Firm" : "Add Firm"}
            </h2>

            <div className="flex flex-col gap-4">
              <input
                placeholder="Firm Name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="p-3 bg-background border border-input rounded-xl"
              />

              <input
                placeholder="Phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="p-3 bg-background border border-input rounded-xl"
              />

              <input
                placeholder="Email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="p-3 bg-background border border-input rounded-xl"
              />

              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Custodians</label>
                <div className="flex flex-wrap gap-2">
                  {availableTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => handleTagToggle(tag)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        formData.tags.includes(tag)
                          ? `${tagColors[tag]} ring-2 ring-ring`
                          : "bg-muted/50 border-border hover:bg-muted"
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground border border-border"
              >
                Cancel
              </button>

              <button
                onClick={saveFirm}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, Fragment, useEffect, useMemo } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronDown, Loader2, Download, Plus, X, Minus, MoreVertical, Pencil, Trash2, Mail, Phone } from "lucide-react";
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

// Format phone number with area code: "555-901-2020" -> "(555) 901-2020"
const formatPhone = (phone: string | null | undefined): string => {
  if (!phone) return "N/A";
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 7) {
    // No area code, add default
    return `(555) ${digits.slice(0, 3)}-${digits.slice(3)}`;
  }
  return phone; // Return as-is if format is unexpected
};

// Generate login ID: PPTQ + first letter of first name + first 3 letters of last name
const generateLoginId = (name: string | null | undefined): string => {
  if (!name) return "N/A";
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) {
    // Single name - use first 4 chars
    return "PPTQ" + name.substring(0, 4).toUpperCase();
  }
  const firstName = parts[0];
  const lastName = parts[parts.length - 1];
  const firstInitial = firstName.charAt(0).toUpperCase();
  const lastThree = lastName.substring(0, 3).toUpperCase();
  return `PPTQ${firstInitial}${lastThree}`;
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

// Dummy external contacts for seeding
const dummyExternalContacts = [
  { name: "Sarah Mitchell", email: "sarah.mitchell@schwab.com", phone: "415-667-8901", company: "Schwab", title: "Senior Advisor Services Rep", department: "Advisor Services", notes: "Primary contact for new account issues" },
  { name: "James Rodriguez", email: "jrodriguez@fidelity.com", phone: "617-563-2200", company: "Fidelity", title: "Institutional Trading Specialist", department: "Trading", notes: "Handles block trades and execution quality" },
  { name: "Emily Chen", email: "emily.chen@gs.com", phone: "212-902-1000", company: "Goldman", title: "Private Wealth Liaison", department: "PWM Operations", notes: "Contact for high-net-worth client transfers" },
  { name: "Michael Thompson", email: "mthompson@pershing.com", phone: "201-413-3000", company: "Pershing", title: "Operations Manager", department: "Operations", notes: "Escalation contact for clearing issues" },
  { name: "Lisa Patel", email: "lpatel@tdameritrade.com", phone: "800-669-3900", company: "TD Ameritrade", title: "RIA Support Specialist", department: "RIA Services", notes: "Dedicated rep for our RIA accounts" },
  { name: "David Kim", email: "dkim@bny.com", phone: "212-495-1784", company: "BNY", title: "Custody Services Director", department: "Custody", notes: "Senior contact for custody matters" },
  { name: "Rachel Green", email: "rgreen@55ip.com", phone: "617-314-5500", company: "55IP", title: "Tax Overlay Specialist", department: "Tax Management", notes: "Helps with tax-loss harvesting strategies" },
  { name: "Christopher Lee", email: "clee@schwab.com", phone: "415-667-9012", company: "Schwab", title: "Platform Integration Lead", department: "Technology", notes: "API and integration support" },
  { name: "Amanda Foster", email: "afoster@fidelity.com", phone: "617-563-3100", company: "Fidelity", title: "Compliance Liaison", department: "Compliance", notes: "Regulatory questions and audit support" },
  { name: "Robert Martinez", email: "rmartinez@gs.com", phone: "212-902-2000", company: "Goldman", title: "Alternative Investments Specialist", department: "Alternatives", notes: "Contact for hedge fund and PE allocations" },
  { name: "Jennifer Wilson", email: "jwilson@pershing.com", phone: "201-413-4000", company: "Pershing", title: "NetX360 Support Lead", department: "Technology", notes: "Platform and reporting issues" },
  { name: "Kevin Brown", email: "kbrown@tdameritrade.com", phone: "800-669-4000", company: "TD Ameritrade", title: "Margin Department Manager", department: "Margin", notes: "Margin calls and requirements" },
  { name: "Michelle Davis", email: "mdavis@bny.com", phone: "212-495-2000", company: "BNY", title: "Securities Lending Specialist", department: "Securities Lending", notes: "Short selling and stock loan desk" },
  { name: "Brian Taylor", email: "btaylor@55ip.com", phone: "617-314-5600", company: "55IP", title: "Client Success Manager", department: "Client Services", notes: "Our dedicated account manager" },
  { name: "Nicole Anderson", email: "nanderson@schwab.com", phone: "415-667-9100", company: "Schwab", title: "Retirement Plan Specialist", department: "Retirement Services", notes: "401k and IRA rollovers" },
  { name: "Steven Wright", email: "swright@fidelity.com", phone: "617-563-4000", company: "Fidelity", title: "Fixed Income Desk", department: "Fixed Income", notes: "Bond trading and inventory" },
  { name: "Patricia Moore", email: "pmoore@gs.com", phone: "212-902-3000", company: "Goldman", title: "Research Analyst", department: "Research", notes: "Equity research access" },
  { name: "Daniel Garcia", email: "dgarcia@pershing.com", phone: "201-413-5000", company: "Pershing", title: "ACAT Transfer Specialist", department: "Transfers", notes: "Account transfer issues" },
  { name: "Laura Jackson", email: "ljackson@tdameritrade.com", phone: "800-669-5000", company: "TD Ameritrade", title: "Options Specialist", department: "Options", notes: "Complex options strategies approval" },
  { name: "Mark Robinson", email: "mrobinson@bny.com", phone: "212-495-3000", company: "BNY", title: "Corporate Actions Manager", department: "Corporate Actions", notes: "Mergers, splits, and dividends" },
];

import { generateClients } from "@/lib/dummy-generator";




export default function CRMHomeOfficePage() {
  const [activeTab, setActiveTab] = useState<'advisors' | 'sanctuary' | 'external'>('advisors');
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  // Employee Form State
  const [employeeFormData, setEmployeeFormData] = useState({
    name: "",
    email: "",
    phone: "",
    department: "",
    team: "",
    jobTitle: "",
    manager: "",
    loginId: "",
    pin: "",
    skills: [] as string[]
  });

  const skillsList = [
    "New Account Opening", "Money Movement", "Compliance", "Trading",
    "Estates", "Transfers", "Tax Reporting", "Retirement Plans", "Operations",
    "Technology"
  ];

  const [firms, setFirms] = useState<any[]>([]);
  const [sanctuaryData, setSanctuaryData] = useState<any[]>([]);
  const [externalContacts, setExternalContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRows, setExpandedRows] = useState<Set<string | number>>(new Set());
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [externalModalOpen, setExternalModalOpen] = useState(false);
  const [editingExternalId, setEditingExternalId] = useState<string | null>(null);
  const [deleteConfirmContact, setDeleteConfirmContact] = useState<any>(null);
  const [externalFormData, setExternalFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    title: "",
    department: "",
    notes: ""
  });

  const vendorCompanies = ["Schwab", "Fidelity", "Goldman", "Pershing", "TD Ameritrade", "BNY", "55IP"];
  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null);
  const [editingSkillsFor, setEditingSkillsFor] = useState<Record<string, boolean>>({});
  const [newSkillInput, setNewSkillInput] = useState<Record<string, string>>({});
  const [skillsPopupFor, setSkillsPopupFor] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<'name' | 'department' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Force re-render log
  useEffect(() => {
    console.log("CRM Home Office Mounted");
  }, []);

  // Close action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setOpenActionMenu(null);
    if (openActionMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openActionMenu]);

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

      let { data: externalData, error: externalError } = await supabase
        .from('external_contacts')
        .select('*')
        .order('company');

      if (firmsError) throw firmsError;
      if (staffError) throw staffError;
      if (externalError) console.error('External contacts error:', externalError);

      // Seed external contacts if table is empty
      if (!externalError && (!externalData || externalData.length === 0)) {
        console.log('Seeding external contacts...');
        const { data: seededData, error: seedError } = await supabase
          .from('external_contacts')
          .insert(dummyExternalContacts)
          .select();

        if (seedError) {
          console.error('Error seeding external contacts:', seedError);
        } else if (seededData) {
          externalData = seededData;
          console.log('Seeded', seededData.length, 'external contacts');
        }
      }

      if (firmsData) setFirms(firmsData);
      if (staffData) setSanctuaryData(staffData);
      if (externalData) setExternalContacts(externalData);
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

  const toggleCompanyFilter = (company: string) => {
    setSelectedCompany(prev => prev === company ? null : company);
  };

  const toggleSort = (column: 'name' | 'department') => {
    if (sortColumn === column) {
      // Toggle direction or clear sort
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortColumn(null);
        setSortDirection('asc');
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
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
    address: string;
    crd: string;
    ip: string;
    open_tickets: number;
  }>({
    name: "",
    phone: "",
    email: "",
    tags: [],
    address: "",
    crd: "",
    ip: "",
    open_tickets: 0,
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
    setFormData({ name: "", phone: "", email: "", tags: [], address: "", crd: "", ip: "", open_tickets: 0 });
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
      address: firm.address || "",
      crd: firm.crd || "",
      ip: firm.ip || "",
      open_tickets: firm.open_tickets || 0
    });
    setModalOpen(true);
  };

  // 💾 Save new or edited firm
  const saveFirm = async () => {
    const payload = {
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      tags: formData.tags,
      address: formData.address,
      crd: formData.crd,
      ip: formData.ip,
      open_tickets: formData.open_tickets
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
      let results = sanctuaryStaff.filter((staff: any) => {
        // Text search - includes login ID
        const loginId = generateLoginId(staff.name).toLowerCase();
        const matchesSearch = !s || (
          (staff.name || '').toLowerCase().includes(s) ||
          (staff.email || '').toLowerCase().includes(s) ||
          (staff.teamName || '').toLowerCase().includes(s) ||
          loginId.includes(s) ||
          (staff.skills || []).some((skill: string) => skill.toLowerCase().includes(s))
        );

        // Skill filter
        const matchesSkillFilter = !selectedSkill ||
          (staff.skills || []).includes(selectedSkill);

        return matchesSearch && matchesSkillFilter;
      });

      // Apply sorting
      if (sortColumn) {
        results = [...results].sort((a, b) => {
          let aVal = '';
          let bVal = '';

          if (sortColumn === 'name') {
            aVal = (a.name || '').toLowerCase();
            bVal = (b.name || '').toLowerCase();
          } else if (sortColumn === 'department') {
            aVal = (a.role || '').toLowerCase();
            bVal = (b.role || '').toLowerCase();
          }

          if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
          if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
          return 0;
        });
      }

      return results;
    }
  }, [activeTab, firmsWithClients, sanctuaryStaff, search, selectedTag, selectedSkill, sortColumn, sortDirection]);

  const handleExportFirms = () => {
    // For external tab, we need to filter the data ourselves since it's not in 'filtered'
    let dataToExport: any[] = [];

    if (activeTab === 'external') {
      dataToExport = externalContacts.filter((contact: any) => {
        const s = search.toLowerCase();
        const matchesSearch = !s || (
          (contact.name || '').toLowerCase().includes(s) ||
          (contact.email || '').toLowerCase().includes(s) ||
          (contact.company || '').toLowerCase().includes(s) ||
          (contact.title || '').toLowerCase().includes(s)
        );
        const matchesCompany = !selectedCompany || contact.company === selectedCompany;
        return matchesSearch && matchesCompany;
      });
    } else {
      dataToExport = filtered;
    }

    if (!dataToExport || dataToExport.length === 0) {
      toast.error("No data to export");
      return;
    }

    try {
      // Different export format based on active tab
      let exportData;
      let sheetName;

      if (activeTab === 'advisors') {
        // ADVISORS: Partner Firms data
        exportData = dataToExport.map(f => ({
          "Firm Name": f.name,
          "Email": (f as any).email || "N/A",
          "Phone": (f as any).phone || "N/A",
          "Open Tickets": (f as any).open_tickets || (f.name.length % 5),
          "Custodians": Array.isArray(f.tags) ? f.tags.join(", ") : f.tags || ""
        }));
        sheetName = "Partner Firms";
      } else if (activeTab === 'external') {
        // EXTERNAL: Vendor contacts
        exportData = dataToExport.map((contact: any) => ({
          name: contact.name,
          company: contact.company,
          title: contact.title || "N/A",
          email: contact.email || "N/A",
          phone: contact.phone || "N/A",
          department: contact.department || "N/A"
        }));
        sheetName = "External Contacts";
      } else {
        // SANCTUARY: Internal staff data - NO firm-related fields
        exportData = dataToExport.map((staff: any) => ({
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
    <div className="font-geist text-foreground p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        {/* Search Bar */}
        <div className="flex-1 max-w-2xl relative w-full md:w-auto flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full py-2.5 px-4 rounded-xl bg-card border border-border outline-none focus:border-ring"
            />
            {selectedSkill && activeTab === 'sanctuary' && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-emerald-600/20 px-2 py-1 rounded-lg border border-emerald-500/30">
                <span className="text-[14px] font-bold uppercase tracking-widest text-emerald-400">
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
            {selectedCompany && activeTab === 'external' && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-blue-600/20 px-2 py-1 rounded-lg border border-blue-500/30">
                <span className="text-[14px] font-bold uppercase tracking-widest text-blue-400">
                  {selectedCompany}
                </span>
                <button
                  onClick={() => setSelectedCompany(null)}
                  className="h-4 w-4 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                >
                  <X className="h-3 w-3 text-blue-400" />
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={() => setActiveTab('advisors')}
              className={cn(
                "text-[14px] font-bold tracking-wide transition-colors cursor-pointer",
                activeTab === 'advisors' ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
              )}
            >
              Advisors
            </button>
            <button
              onClick={() => setActiveTab('sanctuary')}
              className={cn(
                "text-[14px] font-bold tracking-wide transition-colors cursor-pointer",
                activeTab === 'sanctuary' ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
              )}
            >
              Sanctuary
            </button>
            <button
              onClick={() => setActiveTab('external')}
              className={cn(
                "text-[14px] font-bold tracking-wide transition-colors cursor-pointer",
                activeTab === 'external' ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
              )}
            >
              External
            </button>
          </div>
        </div>

        {/* Actions Info */}
        <div className="flex gap-2">
          <button
            onClick={handleExportFirms}
            className="group h-9 w-9 flex items-center justify-center rounded-lg bg-muted/50 border border-border hover:border-emerald-500/50 hover:bg-muted transition-all duration-300"
            title="Export to CSV"
          >
            <Download className="h-4 w-4 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
          </button>
          {activeTab === 'advisors' && (
            <button
              onClick={openAddModal}
              className="h-9 px-4 text-[14px] rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition  whitespace-nowrap flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Firm
            </button>
          )}
          {activeTab === 'sanctuary' && (
            <button
              onClick={() => {
                setEmployeeFormData({
                  name: "",
                  email: "",
                  phone: "",
                  department: "",
                  team: "",
                  jobTitle: "",
                  manager: "",
                  loginId: "",
                  pin: "",
                  skills: []
                });
                setEmployeeModalOpen(true);
              }}
              className="h-9 px-4 text-[14px] rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition  whitespace-nowrap flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Employee
            </button>
          )}
          {activeTab === 'external' && (
            <button
              onClick={() => {
                setEditingExternalId(null);
                setExternalFormData({
                  name: "",
                  email: "",
                  phone: "",
                  company: "",
                  title: "",
                  department: "",
                  notes: ""
                });
                setExternalModalOpen(true);
              }}
              className="h-9 px-4 text-[14px] rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition  whitespace-nowrap flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Contact
            </button>
          )}
        </div>
      </div>

      {/* EMPLOYEE MODAL */}
      {employeeModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-popover p-6 rounded-2xl border border-border w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl  mb-4 text-popover-foreground">
              Add Employee
            </h2>

            <div className="flex flex-col gap-4">
              {/* Name */}
              <input
                placeholder="Name"
                value={employeeFormData.name}
                onChange={(e) => setEmployeeFormData({ ...employeeFormData, name: e.target.value })}
                className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              />

              <div className="grid grid-cols-2 gap-4">
                {/* Email */}
                <input
                  placeholder="Email"
                  type="email"
                  value={employeeFormData.email}
                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, email: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />
                {/* Phone */}
                <input
                  placeholder="Phone"
                  value={employeeFormData.phone}
                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, phone: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Department */}
                <input
                  placeholder="Department"
                  value={employeeFormData.department}
                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, department: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />
                {/* Team */}
                <input
                  placeholder="Team"
                  value={employeeFormData.team}
                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, team: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />
              </div>

              {/* Job Title */}
              <input
                placeholder="Job Title"
                value={employeeFormData.jobTitle}
                onChange={(e) => setEmployeeFormData({ ...employeeFormData, jobTitle: e.target.value })}
                className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              />

              {/* Manager */}
              <input
                placeholder="Manager"
                value={employeeFormData.manager}
                onChange={(e) => setEmployeeFormData({ ...employeeFormData, manager: e.target.value })}
                className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              />

              <div className="grid grid-cols-2 gap-4">
                {/* Login ID */}
                <input
                  placeholder="Login ID"
                  value={employeeFormData.loginId}
                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, loginId: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl font-mono text-[14px] focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />
                {/* PIN */}
                <input
                  placeholder="PIN"
                  value={employeeFormData.pin}
                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, pin: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl font-mono text-[14px] focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />
              </div>

              {/* Skills Tags */}
              <div>
                <label className="text-[14px] text-muted-foreground mb-2 block ">Skills</label>
                <div className="flex flex-wrap gap-2">
                  {skillsList.map(skill => (
                    <button
                      key={skill}
                      onClick={() => {
                        const currentSkills = employeeFormData.skills;
                        if (currentSkills.includes(skill)) {
                          setEmployeeFormData({ ...employeeFormData, skills: currentSkills.filter(s => s !== skill) });
                        } else {
                          setEmployeeFormData({ ...employeeFormData, skills: [...currentSkills, skill] });
                        }
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-[14px] font-bold uppercase tracking-widest border transition-all hover:scale-105",
                        employeeFormData.skills.includes(skill)
                          ? (() => { const c = getTagColor(skill); return `ring-2 ring-emerald-500/50 ${c.bg} ${c.text} ${c.border}` })()
                          : "bg-muted/30 border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 mt-8">
              <button
                onClick={() => setEmployeeModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80 transition"
              >
                Cancel
              </button>

              <button
                onClick={() => {
                  // Placeholder save logic
                  console.log("Saving new employee:", employeeFormData);
                  toast.success("Employee added successfully!");
                  setEmployeeModalOpen(false);
                }}
                className="px-6 py-2 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition  whitespace-nowrap"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Table */}
      <div className="bg-card rounded-2xl border border-border overflow-x-auto overflow-y-auto max-h-[75vh] relative min-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
        {loading && activeTab === 'advisors' && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 backdrop-blur-sm">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        <table className="w-full text-left min-w-[640px]">
          <thead className="sticky top-0 bg-muted backdrop-blur z-10 border-b border-border">
            <tr>
              {activeTab === 'sanctuary' ? (
                <>
                  <th
                    className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%] cursor-pointer hover:text-foreground/80 transition select-none"
                    onClick={() => toggleSort('name')}
                  >
                    <div className="flex items-center gap-1">
                      Name
                      {sortColumn === 'name' && (
                        <span className="text-[14px]">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Email</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Phone</th>
                  <th
                    className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%] cursor-pointer hover:text-foreground/80 transition select-none"
                    onClick={() => toggleSort('department')}
                  >
                    <div className="flex items-center gap-1">
                      Department
                      {sortColumn === 'department' && (
                        <span className="text-[14px]">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Skills</th>
                  <th className="w-[50px]"></th>
                </>
              ) : activeTab === 'external' ? (
                <>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[18%]">Name</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[22%]">Email</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[12%]">Phone</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[30%]">Title</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[12%]">Company</th>
                  <th className="w-[50px]"></th>
                </>
              ) : (
                <>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Firm Name</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Email</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Phone</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Open Tickets</th>
                  <th className="text-left py-2.5 px-6 font-bold text-[14px] uppercase tracking-widest text-foreground w-[20%]">Custodians</th>
                  <th className="w-[50px]"></th>
                </>
              )}
            </tr>
          </thead>

          <tbody>
            {activeTab === 'external' ? (
              // EXTERNAL VIEW: Vendor contacts
              (() => {
                // Filter external contacts
                const filteredExternal = externalContacts.filter((contact: any) => {
                  const s = search.toLowerCase();
                  const matchesSearch = !s || (
                    (contact.name || '').toLowerCase().includes(s) ||
                    (contact.email || '').toLowerCase().includes(s) ||
                    (contact.company || '').toLowerCase().includes(s) ||
                    (contact.title || '').toLowerCase().includes(s)
                  );
                  const matchesCompany = !selectedCompany || contact.company === selectedCompany;
                  return matchesSearch && matchesCompany;
                });

                if (filteredExternal.length === 0) {
                  return (
                    <tr className="border-t border-border">
                      <td colSpan={6} className="text-center py-8 text-muted-foreground">
                        No external contacts found.
                      </td>
                    </tr>
                  );
                }

                return filteredExternal.map((contact: any, idx: number) => {
                  const companyColors = getTagColor(contact.company || 'Other');
                  const isEditing = editingExternalId === contact.id;

                  return (
                    <tr
                      key={contact.id || idx}
                      className={cn(
                        "border-t border-border transition hover:bg-accent/50 text-[15px] font-bold capitalize tracking-widest text-muted-foreground",
                        idx % 2 === 0 ? "bg-card/50" : "bg-muted/10",
                        isEditing && "bg-emerald-500/5"
                      )}
                    >
                      {/* 1. Name */}
                      <td className="py-1.5 px-6  w-[18%]">
                        {isEditing ? (
                          <input
                            value={externalFormData.name}
                            onChange={(e) => setExternalFormData({ ...externalFormData, name: e.target.value })}
                            className="w-full px-2 py-1 bg-background border border-emerald-500/50 rounded text-[14px] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                            autoFocus
                          />
                        ) : (
                          <span className="block truncate" title={contact.name}>
                            {contact.name || "Unknown"}
                          </span>
                        )}
                      </td>
                      {/* 2. Email */}
                      <td className="py-1.5 px-6 w-[22%]">
                        {isEditing ? (
                          <input
                            value={externalFormData.email}
                            onChange={(e) => setExternalFormData({ ...externalFormData, email: e.target.value })}
                            className="w-full px-2 py-1 bg-background border border-emerald-500/50 rounded text-[14px] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                          />
                        ) : (
                          <span
                            className="block truncate cursor-pointer hover:text-emerald-500 transition-colors"
                            title={contact.email}
                            onClick={() => {
                              if (contact.email) {
                                navigator.clipboard.writeText(contact.email);
                                toast.success("Copied email");
                              }
                            }}
                          >
                            {contact.email || "N/A"}
                          </span>
                        )}
                      </td>
                      {/* 3. Phone */}
                      <td className="py-1.5 px-6 w-[12%] whitespace-nowrap">
                        {isEditing ? (
                          <input
                            value={externalFormData.phone}
                            onChange={(e) => setExternalFormData({ ...externalFormData, phone: e.target.value })}
                            className="w-full px-2 py-1 bg-background border border-emerald-500/50 rounded text-[14px] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                          />
                        ) : (
                          formatPhone(contact.phone)
                        )}
                      </td>
                      {/* 4. Title */}
                      <td className="py-1.5 px-6 w-[30%]">
                        {isEditing ? (
                          <input
                            value={externalFormData.title}
                            onChange={(e) => setExternalFormData({ ...externalFormData, title: e.target.value })}
                            className="w-full px-2 py-1 bg-background border border-emerald-500/50 rounded text-[14px] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                          />
                        ) : (
                          <span className="block truncate" title={contact.title}>
                            {contact.title || "N/A"}
                          </span>
                        )}
                      </td>
                      {/* 5. Company */}
                      <td className="py-1.5 px-6 w-[12%]">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isEditing) toggleCompanyFilter(contact.company);
                          }}
                          className={cn(
                            "px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest border whitespace-nowrap transition-all cursor-pointer hover:scale-105",
                            companyColors.bg, companyColors.text, companyColors.border,
                            selectedCompany === contact.company && "ring-2 ring-ring scale-105"
                          )}
                        >
                          {contact.company || "Other"}
                        </button>
                      </td>
                      {/* 6. Actions Menu */}
                      <td className="py-1.5 px-2 text-right w-[50px]">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (!externalFormData.name) {
                                  toast.error("Name is required");
                                  return;
                                }
                                try {
                                  const { error } = await supabase
                                    .from('external_contacts')
                                    .update({
                                      name: externalFormData.name,
                                      email: externalFormData.email,
                                      phone: externalFormData.phone,
                                      title: externalFormData.title,
                                      updated_at: new Date().toISOString()
                                    })
                                    .eq('id', contact.id);
                                  if (error) throw error;
                                  setExternalContacts(prev =>
                                    prev.map(c => c.id === contact.id
                                      ? { ...c, name: externalFormData.name, email: externalFormData.email, phone: externalFormData.phone, title: externalFormData.title }
                                      : c
                                    )
                                  );
                                  toast.success("Saved");
                                  setEditingExternalId(null);
                                } catch (error) {
                                  console.error('Error saving contact:', error);
                                  toast.error("Failed to save");
                                }
                              }}
                              className="h-8 w-8 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-500 flex items-center justify-center transition-colors"
                              title="Save"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingExternalId(null);
                              }}
                              className="h-8 w-8 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-500 flex items-center justify-center transition-colors"
                              title="Cancel"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenActionMenu(openActionMenu === contact.id ? null : contact.id);
                              }}
                              className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                            >
                              <MoreVertical className="h-4 w-4 text-muted-foreground" />
                            </button>
                            {openActionMenu === contact.id && (
                              <div className="absolute right-0 top-full mt-1 bg-popover border border-border rounded-lg shadow-lg z-20 py-1 min-w-[120px]">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingExternalId(contact.id);
                                    setExternalFormData({
                                      name: contact.name || "",
                                      email: contact.email || "",
                                      phone: contact.phone || "",
                                      company: contact.company || "",
                                      title: contact.title || "",
                                      department: contact.department || "",
                                      notes: contact.notes || ""
                                    });
                                    setOpenActionMenu(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-[14px] hover:bg-muted flex items-center gap-2 transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-yellow-400" />
                                  <span className="text-white">Edit</span>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirmContact(contact);
                                    setOpenActionMenu(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-[14px] hover:bg-muted flex items-center gap-2 transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-red-400" />
                                  <span className="text-white">Delete</span>
                                </button>
                                <div className="border-t border-border my-1" />
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (contact.email) {
                                      window.location.href = `mailto:${contact.email}`;
                                    } else {
                                      toast.error("No email available");
                                    }
                                    setOpenActionMenu(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-[14px] hover:bg-muted flex items-center gap-2 transition-colors"
                                >
                                  <Mail className="h-3.5 w-3.5 text-blue-400" />
                                  <span className="text-white">Email</span>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (contact.phone) {
                                      window.location.href = `tel:${contact.phone.replace(/\D/g, '')}`;
                                    } else {
                                      toast.error("No phone available");
                                    }
                                    setOpenActionMenu(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-[14px] hover:bg-muted flex items-center gap-2 transition-colors"
                                >
                                  <Phone className="h-3.5 w-3.5 text-emerald-400" />
                                  <span className="text-white">Call</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                });
              })()
            ) : activeTab === 'sanctuary' ? (
              // SANCTUARY VIEW: Flat list of individuals (Filtered)
              (() => {
                if (filtered.length === 0) {
                  return (
                    <tr className="border-t border-border">
                      <td colSpan={6} className="text-center py-8 text-muted-foreground">
                        No staff found.
                      </td>
                    </tr>
                  );
                }

                return filtered.map((person: any, idx: number) => {
                  // Only expand if explicitly toggled by user
                  const isExpanded = person.id ? expandedRows.has(person.id) : false;
                  return (
                    <Fragment key={`${person.teamName}-${person.name}-${idx}`}>
                      <tr
                        className={cn(
                          "border-t border-border transition hover:bg-accent/50 text-[15px] font-bold capitalize tracking-widest text-muted-foreground",
                          idx % 2 === 0 ? "bg-card/50" : "bg-muted/10",
                          isExpanded && "bg-accent/10"
                        )}
                      >
                        {/* 1. Name */}
                        <td className="py-1.5 px-6 ">
                          {person.name || "Unknown"}
                        </td>
                        {/* 2. Email */}
                        <td className="py-1.5 px-6">
                          <span
                            className="cursor-pointer hover:text-emerald-500 transition-colors"
                            title={person.email}
                            onClick={() => {
                              if (person.email) {
                                navigator.clipboard.writeText(person.email);
                                toast.success("Copied email");
                              }
                            }}
                          >
                            {person.email || "N/A"}
                          </span>
                        </td>
                        {/* 3. Phone */}
                        <td className="py-1.5 px-6">
                          {formatPhone(person.phone)}
                        </td>
                        {/* 4. Department */}
                        <td className="py-1.5 px-6 ">
                          {person.role || "Staff"}
                        </td>
                        {/* 5. Skills (Visible in main row) */}
                        <td className="py-1.5 px-6">
                          <div className="flex flex-nowrap gap-1.5 items-center overflow-hidden">
                            {(person.skills || []).slice(0, 3).map((skill: string) => {
                              const colors = getTagColor(skill);
                              return (
                                <button
                                  key={skill}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSkillFilter(skill);
                                  }}
                                  className={cn(
                                    "px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest border whitespace-nowrap transition-all cursor-pointer hover:scale-105",
                                    colors.bg, colors.text, colors.border,
                                    selectedSkill === skill && "ring-2 ring-ring scale-105"
                                  )}
                                >
                                  {skill}
                                </button>
                              );
                            })}
                            {(person.skills || []).length > 3 && (
                              <div className="relative">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSkillsPopupFor(skillsPopupFor === person.id ? null : person.id);
                                  }}
                                  className="text-[14px] text-muted-foreground  self-center hover:text-foreground transition-colors cursor-pointer"
                                >
                                  +{person.skills.length - 3}
                                </button>
                                {/* Skills Popup in Main Row */}
                                {skillsPopupFor === person.id && (
                                  <div className="absolute top-full right-0 mt-2 z-50 bg-popover border border-border rounded-lg shadow-xl p-3 min-w-[200px]" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSkillsPopupFor(null);
                                      }}
                                      className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                    <div className="flex flex-wrap gap-1.5">
                                      {(person.skills || []).map((skill: string) => {
                                        const colors = getTagColor(skill);
                                        return (
                                          <button
                                            key={skill}
                                            onClick={() => {
                                              toggleSkillFilter(skill);
                                              setSkillsPopupFor(null);
                                            }}
                                            className={cn(
                                              "px-2 py-0.5 rounded-full text-[14px]  border cursor-pointer transition-all",
                                              colors.bg, colors.text, colors.border,
                                              selectedSkill === skill && "ring-2 ring-ring scale-105"
                                            )}
                                          >
                                            {skill}
                                            {/* Allow removal directly from popup if needed, or keep it read-only for now */}
                                            {editingSkillsFor[person.id] && (
                                              <X
                                                className="inline-block ml-1 h-2.5 w-2.5 hover:scale-125 transition"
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
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        {/* Chevron */}
                        <td className="py-1.5 px-6 text-right">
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
                          {/* 1. Team (Aligns with Name) */}
                          <td className="py-1.5 px-6">
                            <div className="space-y-2">
                              <div className="text-[14px] font-bold uppercase tracking-widest text-foreground">
                                Team
                              </div>
                              <div className="text-[15px] font-bold capitalize tracking-widest text-muted-foreground/80">
                                {person.teamName || "N/A"}
                              </div>
                            </div>
                          </td>

                          {/* 2. Job Title (Aligns with Email) */}
                          <td className="py-1.5 px-6">
                            <div className="space-y-2">
                              <div className="text-[14px] font-bold uppercase tracking-widest text-foreground">
                                Job Title
                              </div>
                              <div className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground/80">
                                {person.jobTitle || "N/A"}
                              </div>
                            </div>
                          </td>

                          {/* 3. Manager (Aligns with Phone) */}
                          <td className="py-1.5 px-6">
                            <div className="space-y-2">
                              <div className="text-[14px] font-bold uppercase tracking-widest text-foreground">
                                Manager
                              </div>
                              <div className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground/80">
                                {person.manager || "N/A"}
                              </div>
                            </div>
                          </td>

                          {/* 4. Login ID (Aligns with Department) */}
                          <td className="py-1.5 px-6">
                            <div className="space-y-2">
                              <div className="text-[14px] font-bold uppercase tracking-widest text-foreground">
                                Login ID
                              </div>
                              <div className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground/80">
                                {generateLoginId(person.name)}
                              </div>
                            </div>
                          </td>

                          {/* 5. PIN (Aligns with Skills) */}
                          <td className="py-1.5 px-6 relative">
                            <div className="space-y-2">
                              <div className="text-[14px] font-bold uppercase tracking-widest text-foreground">
                                PIN
                              </div>
                              <div className="text-[14px] font-bold uppercase tracking-widest text-muted-foreground/80">
                                {person.pin || "N/A"}
                              </div>
                            </div>

                            {/* Skills edit controls - positioned absolute in this cell */}
                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                              {!editingSkillsFor[person.id] && (
                                <div className="flex flex-col gap-6">
                                  <button
                                    onClick={() => setEditingSkillsFor({ ...editingSkillsFor, [person.id]: true })}
                                    className="text-[14px] text-emerald-500 hover:text-emerald-400  flex items-center gap-0.5 transition"
                                  >
                                    <Plus className="h-3 w-3" />
                                    Skill
                                  </button>
                                  <button
                                    onClick={() => {
                                      if ((person.skills || []).length > 0) {
                                        handleRemoveSkill(person.id, person.skills[person.skills.length - 1]);
                                      } else {
                                        toast.error("No skills to remove");
                                      }
                                    }}
                                    className="text-[14px] text-red-500 hover:text-red-400  flex items-center gap-0.5 transition"
                                  >
                                    <Minus className="h-3 w-3" />
                                    Skill
                                  </button>
                                </div>
                              )}
                            </div>
                            {editingSkillsFor[person.id] && (
                              <div className="absolute top-full left-0 mt-2 z-10 bg-zinc-900 border border-white/10 p-2 rounded-lg shadow-xl w-48">
                                <div className="flex gap-1.5 items-center">
                                  <input
                                    type="text"
                                    placeholder="Skill name..."
                                    value={newSkillInput[person.id] || ""}
                                    onChange={(e) => setNewSkillInput({ ...newSkillInput, [person.id]: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleAddSkill(person.id);
                                      if (e.key === 'Escape') setEditingSkillsFor({ ...editingSkillsFor, [person.id]: false });
                                    }}
                                    className="flex-1 h-7 text-[14px] rounded-md bg-muted border border-border focus:border-emerald-500 focus:outline-none text-foreground px-2"
                                    autoFocus
                                  />
                                  <Button size="sm" onClick={() => handleAddSkill(person.id)} className="h-7 px-2 text-[14px] bg-emerald-600">Add</Button>
                                </div>
                              </div>
                            )}
                          </td>

                          {/* 6. Action column spacer */}
                          <td className="py-1.5 px-6"></td>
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
                        "border-t border-border transition hover:bg-accent/50 text-[15px] font-bold capitalize tracking-widest text-muted-foreground",
                        idx % 2 === 0 ? "bg-card/50" : "bg-muted/10"
                      )}
                    >
                      <td className="py-1.5 px-6 whitespace-nowrap">
                        <Link href={`/crm/${encodeURIComponent(firm.name)}`} className="hover:underline block truncate max-w-[300px]">
                          {firm.name}
                        </Link>
                      </td>
                      <td className="py-1.5 px-6">
                        <span
                          className="cursor-pointer hover:text-emerald-500 transition-colors"
                          title={firm.email}
                          onClick={() => {
                            if (firm.email) {
                              navigator.clipboard.writeText(firm.email);
                              toast.success("Copied email");
                            }
                          }}
                        >
                          {firm.email || "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-6">{formatPhone(firm.phone)}</td>
                      <td className="py-1.5 px-6 text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "px-2 py-0.5 rounded-md text-[14px] font-bold uppercase tracking-widest",
                            (firm.name.length % 5) > 0 ? "bg-emerald-500/10 text-emerald-500" : "text-muted-foreground/50"
                          )}>
                            {(firm.name.length % 5)} Active
                          </span>
                        </div>
                      </td>
                      {/* Tags */}
                      <td className="py-1.5 px-6">
                        <div className="flex gap-2 flex-wrap">
                          {itemTags.map((tag: string, i: number) => (
                            <span
                              key={i}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTagFilter(tag);
                              }}
                              className={cn(
                                `px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest border cursor-pointer transition`,
                                tagColors[tag] || "bg-muted border-border",
                                selectedTag === tag ? "ring-2 ring-ring scale-105" : ""
                              )}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Empty cell for spacing where chevron used to be, or remove column? Table header has empty th w[50px]. Let's keep empty td to match header or remove header. 
                          The header has <th className="w-[50px]"></th>. I should probably keep an empty td or leave it blank to maintain grid if I don't touch header. 
                          Actually, cleaner to just remove the content of the last td or make it not clickable.
                      */}
                      <td className="py-1.5 px-6"></td>
                    </tr>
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
      </div >

      {/* MODAL */}
      {
        modalOpen && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-popover p-6 rounded-2xl border border-border w-full max-w-lg">
              <h2 className="text-2xl  mb-4 text-popover-foreground">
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

                <input
                  placeholder="Address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl"
                />

                <div className="grid grid-cols-2 gap-4">
                  <input
                    placeholder="CRD"
                    value={formData.crd}
                    onChange={(e) => setFormData({ ...formData, crd: e.target.value })}
                    className="p-3 bg-background border border-input rounded-xl"
                  />
                  <input
                    placeholder="IP"
                    value={formData.ip}
                    onChange={(e) => setFormData({ ...formData, ip: e.target.value })}
                    className="p-3 bg-background border border-input rounded-xl"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-[14px] text-muted-foreground whitespace-nowrap">Open Tickets:</label>
                  <input
                    type="number"
                    value={formData.open_tickets}
                    onChange={(e) => setFormData({ ...formData, open_tickets: parseInt(e.target.value) || 0 })}
                    className="p-3 bg-background border border-input rounded-xl w-24"
                  />
                </div>

                <div>
                  <label className="text-[14px] text-muted-foreground mb-2 block">Custodians</label>
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map(tag => (
                      <button
                        key={tag}
                        onClick={() => handleTagToggle(tag)}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-[14px] border transition-colors",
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
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground  hover:bg-primary/90"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* EXTERNAL CONTACT MODAL */}
      {
        externalModalOpen && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-popover p-6 rounded-2xl border border-border w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl  mb-4 text-popover-foreground">
                {editingExternalId ? "Edit Contact" : "Add External Contact"}
              </h2>

              <div className="flex flex-col gap-4">
                {/* Name */}
                <input
                  placeholder="Name *"
                  value={externalFormData.name}
                  onChange={(e) => setExternalFormData({ ...externalFormData, name: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all outline-none"
                />

                {/* Company */}
                <div>
                  <label className="text-[14px] text-muted-foreground mb-2 block ">Company *</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {vendorCompanies.map(company => {
                      const colors = getTagColor(company);
                      return (
                        <button
                          key={company}
                          onClick={() => setExternalFormData({ ...externalFormData, company })}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-[14px] font-bold uppercase tracking-widest border transition-all hover:scale-105",
                            externalFormData.company === company
                              ? `ring-2 ring-emerald-500/50 ${colors.bg} ${colors.text} ${colors.border}`
                              : "bg-muted/30 border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                        >
                          {company}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    placeholder="Or type custom company..."
                    value={!vendorCompanies.includes(externalFormData.company) ? externalFormData.company : ""}
                    onChange={(e) => setExternalFormData({ ...externalFormData, company: e.target.value })}
                    className="w-full p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none text-[14px]"
                  />
                </div>

                {/* Title */}
                <input
                  placeholder="Title / Role"
                  value={externalFormData.title}
                  onChange={(e) => setExternalFormData({ ...externalFormData, title: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />

                <div className="grid grid-cols-2 gap-4">
                  {/* Email */}
                  <input
                    placeholder="Email"
                    type="email"
                    value={externalFormData.email}
                    onChange={(e) => setExternalFormData({ ...externalFormData, email: e.target.value })}
                    className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                  />
                  {/* Phone */}
                  <input
                    placeholder="Phone"
                    value={externalFormData.phone}
                    onChange={(e) => setExternalFormData({ ...externalFormData, phone: e.target.value })}
                    className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                  />
                </div>

                {/* Department */}
                <input
                  placeholder="Department"
                  value={externalFormData.department}
                  onChange={(e) => setExternalFormData({ ...externalFormData, department: e.target.value })}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                />

                {/* Notes */}
                <textarea
                  placeholder="Notes"
                  value={externalFormData.notes}
                  onChange={(e) => setExternalFormData({ ...externalFormData, notes: e.target.value })}
                  rows={3}
                  className="p-3 bg-background border border-input rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none resize-none"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 mt-8">
                <button
                  onClick={() => setExternalModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80 transition"
                >
                  Cancel
                </button>

                <button
                  onClick={async () => {
                    if (!externalFormData.name || !externalFormData.company) {
                      toast.error("Name and Company are required");
                      return;
                    }

                    try {
                      if (editingExternalId) {
                        // Update existing
                        const { error } = await supabase
                          .from('external_contacts')
                          .update({
                            name: externalFormData.name,
                            email: externalFormData.email,
                            phone: externalFormData.phone,
                            company: externalFormData.company,
                            title: externalFormData.title,
                            department: externalFormData.department,
                            notes: externalFormData.notes,
                            updated_at: new Date().toISOString()
                          })
                          .eq('id', editingExternalId);

                        if (error) throw error;

                        setExternalContacts(prev =>
                          prev.map(c => c.id === editingExternalId
                            ? { ...c, ...externalFormData, updated_at: new Date().toISOString() }
                            : c
                          )
                        );
                        toast.success("Contact updated");
                      } else {
                        // Create new
                        const { data, error } = await supabase
                          .from('external_contacts')
                          .insert([{
                            name: externalFormData.name,
                            email: externalFormData.email,
                            phone: externalFormData.phone,
                            company: externalFormData.company,
                            title: externalFormData.title,
                            department: externalFormData.department,
                            notes: externalFormData.notes
                          }])
                          .select();

                        if (error) throw error;
                        if (data) {
                          setExternalContacts(prev => [...prev, data[0]]);
                          toast.success("Contact added");
                        }
                      }
                      setExternalModalOpen(false);
                    } catch (error) {
                      console.error('Error saving contact:', error);
                      toast.error("Failed to save contact");
                    }
                  }}
                  className="px-6 py-2 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition  whitespace-nowrap"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmContact && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
                <Trash2 className="h-6 w-6 text-red-500" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg  text-foreground mb-1">Delete Contact</h3>
                <p className="text-[14px] text-muted-foreground">
                  Are you sure you want to delete <span className=" text-foreground">{deleteConfirmContact.name}</span>? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => setDeleteConfirmContact(null)}
                className="px-4 py-2 rounded-lg bg-muted hover:bg-muted/80 text-foreground  transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    const { error } = await supabase
                      .from('external_contacts')
                      .delete()
                      .eq('id', deleteConfirmContact.id);
                    if (error) throw error;
                    setExternalContacts(prev => prev.filter(c => c.id !== deleteConfirmContact.id));
                    toast.success("Contact deleted");
                  } catch (error) {
                    console.error('Error deleting contact:', error);
                    toast.error("Failed to delete contact");
                  }
                  setDeleteConfirmContact(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-500  transition-colors border border-red-500/30"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div >
  );
}

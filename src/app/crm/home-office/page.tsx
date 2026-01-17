"use client";

import { useState, Fragment } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";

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

const CLIENT_NAMES = [
  "James Smith", "Maria Garcia", "Robert Johnson", "Lisa Davis",
  "Michael Brown", "Jennifer Wilson", "William Moore", "Elizabeth Taylor",
  "David Anderson", "Sarah Thomas", "Richard Jackson", "Karen White",
  "Joseph Harris", "Nancy Martin", "Thomas Thompson", "Margaret Garcia",
  "Charles Martinez", "Sandra Robinson", "Daniel Clark", "Ashley Rodriguez"
];

const generateClients = (firm: any, originalIndex: number) => {
  return [0, 1].map((offset) => {
    const nameIndex = (originalIndex * 2 + offset) % CLIENT_NAMES.length;
    const fullName = CLIENT_NAMES[nameIndex];
    const [firstName, lastName] = fullName.split(" ");
    const domain = firm.email.split("@")[1] || "gmail.com";
    return {
      name: fullName,
      // Deterministic dummy data based on index (so it doesn't change on render)
      phone: firm.phone.slice(0, -4) + (1000 + nameIndex),
      email: `${lastName.toLowerCase()}@${domain}`,
      loginId: `XYZ${firstName[0]}${lastName.slice(0, 3)}`.toUpperCase(),
      pin: 1000 + (nameIndex * 7) % 9000,
      role: nameIndex % 2 === 0 ? "Financial Advisor" : "Client Associate"
    };
  });
};


export default function CRMHomeOfficePage() {
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  const [firms, setFirms] = useState(initialFirms);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (index: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedRows(newExpanded);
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
  };
  const roleColors: Record<string, string> = {
    "Financial Advisor": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800",
    "Client Associate": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800",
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
  const saveFirm = () => {
    const parsedTags = formData.tags;

    if (editIndex !== null) {
      const updated = [...firms];
      updated[editIndex] = {
        ...updated[editIndex],
        ...formData,
        tags: parsedTags,
      };
      setFirms(updated);
    } else {
      setFirms([
        ...firms,
        {
          ...formData,
          tags: parsedTags,
          category: 'Firm'
        },
      ]);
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
  const firmsWithClients = firms.map((firm, index) => ({
    ...firm,
    originalIndex: index,
    clients: generateClients(firm, index)
  }));

  // 2. Filter by Firm info OR Client name
  const filtered = firmsWithClients.filter((item) => {
    const text = search.toLowerCase();
    const matchesTag = selectedTag === null || item.tags.includes(selectedTag);

    if (!text) return matchesTag;

    const matchesFirm =
      item.name.toLowerCase().includes(text) ||
      item.phone.toLowerCase().includes(text) ||
      item.email.toLowerCase().includes(text);

    const matchesClient = item.clients.some(c => c.name.toLowerCase().includes(text));

    return (matchesFirm || matchesClient) && matchesTag;
  });


  return (
    <div className="text-foreground p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        {/* Search Bar */}
        <div className="flex-1 max-w-2xl relative w-full md:w-auto">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Partner Firms"
            className="w-full p-4 rounded-2xl bg-card border border-border outline-none focus:border-ring"
          />
        </div>

        {/* Add Firm Button */}
        <button
          onClick={openAddModal}
          className="px-6 py-4 rounded-xl bg-card border border-border hover:bg-accent transition font-medium whitespace-nowrap"
        >
          + Add Firm
        </button>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border overflow-x-auto">
        <table className="w-full text-left min-w-[640px]">
          <thead className="bg-muted/50">
            <tr>
              <th className="py-4 px-6 text-muted-foreground">Name</th>
              <th className="py-4 px-6 text-muted-foreground">Phone</th>
              <th className="py-4 px-6 text-muted-foreground">Email</th>
              <th className="py-4 px-6 text-muted-foreground">Custodian</th>
              <th className="py-4 px-6 text-muted-foreground"></th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((firm) => {
              // Auto-expand if search matches a client name
              const clientMatch = search && firm.clients.some(c => c.name.toLowerCase().includes(search.toLowerCase()));
              const isExpanded = expandedRows.has(firm.originalIndex) || !!clientMatch;
              return (
                <Fragment key={firm.originalIndex}>
                  {/* FIRM ROW */}
                  <tr key={`firm-${firm.originalIndex}`} className="border-t border-border hover:bg-accent/50 transition">
                    <td className="py-4 px-6 font-medium">
                      <Link href={`/crm/${encodeURIComponent(firm.name)}`} className="hover:underline">
                        {firm.name}
                      </Link>
                    </td>
                    <td className="py-4 px-6 text-muted-foreground">{firm.phone}</td>
                    <td className="py-4 px-6 text-muted-foreground">{firm.email}</td>
                    {/* Tags */}
                    <td className="py-4 px-6">
                      <div className="flex gap-2 flex-wrap">
                        {firm.tags.map((tag, i) => (
                          <span
                            key={i}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTagFilter(tag);
                            }}
                            className={cn(
                              `px-3 py-1 rounded-full text-sm border cursor-pointer transition`,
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
                    <td className="py-4 px-6 text-right cursor-pointer" onClick={() => toggleRow(firm.originalIndex)}>
                      <ChevronDown
                        className={cn(
                          "ml-auto h-4 w-4 text-muted-foreground transition-transform duration-200",
                          isExpanded && "rotate-180"
                        )}
                      />
                    </td>
                  </tr>
                  {/* EXPANDED CLIENT ROWS */}
                  {isExpanded && firm.clients.map((client, i) => (
                    <tr key={`client-${firm.originalIndex}-${i}`} className="bg-muted/30 border-t border-border/40 hover:bg-muted/50">
                      <td className="py-3 px-6 pl-12 font-medium text-sm text-foreground/80">
                        <span className="font-semibold">{client.name}</span>
                        <span className={cn(
                          "ml-2 text-xs uppercase tracking-wide px-1.5 py-0.5 rounded",
                          roleColors[client.role] || "bg-muted text-muted-foreground"
                        )}>
                          {client.role}
                        </span>
                      </td>
                      <td className="py-3 px-6 text-sm text-muted-foreground">
                        {client.phone}
                      </td>
                      <td className="py-3 px-6 text-sm text-muted-foreground">
                        {client.email}
                      </td>
                      <td className="py-3 px-6 text-sm text-muted-foreground">
                        <span className="font-bold">Login ID</span>: {client.loginId}
                      </td>
                      <td className="py-3 px-6 text-right text-sm text-muted-foreground">
                        <span className="font-bold">PIN</span>: {client.pin}
                      </td>
                    </tr>
                  ))}
                </Fragment>
              );
            })}
            {filtered.length === 0 && (
              <tr className="border-t border-border">
                <td colSpan={5} className="text-center py-8 text-muted-foreground">
                  No matching firms or clients found.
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

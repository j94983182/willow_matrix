"use client";

import React from "react";
import {
  Plus,
  Settings,
  Filter,
  Download,
  Upload,
  Tag,
  Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AddAdvisorModal } from "@/components/crm/AddAdvisorModal";
import { FilterAdvisorsModal } from "@/components/crm/FilterAdvisorsModal";
import { ManageTagsModal } from "@/components/crm/ManageTagsModal"; // IMPORT NEW MANAGE TAGS MODAL
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Printer } from "lucide-react";

interface Contact {
  id: string;
  name: string;
  phone: string;
  email: string;
  tags: string[];
}

const DUMMY_CONTACTS: Contact[] = [
  { id: "1", name: "Alice Johnson", phone: "555-0101", email: "alice.johnson@example.com", tags: ["VIP", "Prospect"] },
  { id: "2", name: "Bob Smith", phone: "555-0102", email: "bob.smith@example.com", tags: ["Client"] },
  { id: "3", name: "Charlie Brown", phone: "555-0103", email: "charlie.brown@example.com", tags: ["Lead"] },
  { id: "4", name: "Diana Prince", phone: "555-0104", email: "diana.prince@example.com", tags: ["VIP"] },
  { id: "5", name: "Evan Wright", phone: "555-0105", email: "evan.wright@example.com", tags: ["Client", "Referral"] },
  { id: "6", name: "Fiona Gallagher", phone: "555-0106", email: "fiona.gallagher@example.com", tags: ["Prospect"] },
  { id: "7", name: "George Martin", phone: "555-0107", email: "george.martin@example.com", tags: ["Lead"] },
  { id: "8", name: "Hannah Abbott", phone: "555-0108", email: "hannah.abbott@example.com", tags: ["Client"] },
  { id: "9", name: "Ian Malcolm", phone: "555-0109", email: "ian.malcolm@example.com", tags: ["VIP"] },
  { id: "10", name: "Julia Styles", phone: "555-0110", email: "julia.styles@example.com", tags: ["Prospect"] },
];

const getTagColor = (tag: string) => {
  switch (tag) {
    case "VIP": return "border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400";
    case "Prospect": return "border-yellow-200 bg-yellow-100 text-yellow-700 dark:border-yellow-500/20 dark:bg-yellow-500/10 dark:text-yellow-400";
    case "Client": return "border-teal-200 bg-teal-100 text-teal-700 dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-400";
    case "Lead": return "border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400";
    case "Referral": return "border-purple-200 bg-purple-100 text-purple-700 dark:border-purple-500/20 dark:bg-purple-500/10 dark:text-purple-400";
    case "Family": return "border-pink-200 bg-pink-100 text-pink-700 dark:border-pink-500/20 dark:bg-pink-500/10 dark:text-pink-400";
    case "Business": return "border-indigo-200 bg-indigo-100 text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400";
    case "Friend": return "border-orange-200 bg-orange-100 text-orange-700 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400";
    case "Vendor": return "border-red-200 bg-red-100 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400";
    case "Partner": return "border-cyan-200 bg-cyan-100 text-cyan-700 dark:border-cyan-500/20 dark:bg-cyan-500/10 dark:text-cyan-400";
    case "Investor": return "border-violet-200 bg-violet-100 text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-400";
    case "Employee": return "border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400";
    default: return "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-400";
  }
};

export default function AdvisorsPage() {
  const { toast } = useToast();
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>(["VIP", "Prospect", "Client", "Lead", "Referral", "Family", "Business", "Friend", "Vendor", "Partner", "Investor", "Employee"]);

  // const handleManageTags = () => {
  //   toast({
  //     title: "Manage Tags",
  //     description: "This feature is coming soon!",
  //   });
  // };

  const handleToggleSelectAll = () => {
    if (selectedContacts.size === DUMMY_CONTACTS.length) {
      setSelectedContacts(new Set());
    } else {
      setSelectedContacts(new Set(DUMMY_CONTACTS.map(c => c.id)));
    }
  };

  const handleToggleSelect = (id: string) => {
    const newSelected = new Set(selectedContacts);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedContacts(newSelected);
  };

  const sortedContacts = useMemo(() => {
    if (!sortOrder) return DUMMY_CONTACTS;
    return [...DUMMY_CONTACTS].sort((a, b) => {
      if (sortOrder === 'asc') return a.name.localeCompare(b.name);
      return b.name.localeCompare(a.name);
    });
  }, [sortOrder]);

  return (
    <div className="flex h-full flex-col space-y-6 p-8">

      {/* --- Top Header & Controls --- */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        {/* Title & Count */}
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Contacts</h1>
          <div className="rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
            {DUMMY_CONTACTS.length}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">

          {/* Sorting / Ordering Links */}
          <div className="hidden text-sm text-zinc-500 md:flex md:items-center md:gap-3">
            <span>Order:</span>
            <button className="font-medium text-zinc-900 hover:underline dark:text-white">Recent</button>
            <button className="hover:text-zinc-900 dark:hover:text-white transition-colors">Created</button>
            <button
              onClick={() => setSortOrder('asc')}
              className={`transition-colors ${sortOrder === 'asc' ? 'font-bold text-zinc-900 dark:text-white' : 'hover:text-zinc-900 dark:hover:text-white'}`}
            >
              A-Z
            </button>
            <button
              onClick={() => setSortOrder('desc')}
              className={`transition-colors ${sortOrder === 'desc' ? 'font-bold text-zinc-900 dark:text-white' : 'hover:text-zinc-900 dark:hover:text-white'}`}
            >
              Z-A
            </button>
          </div>

          <div className="h-4 w-px bg-zinc-300 dark:bg-zinc-800 mx-2 hidden md:block" />

          {/* Action Buttons */}
          <FilterAdvisorsModal />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="bg-white dark:bg-transparent border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:text-white">
                <Settings className="mr-2 h-4 w-4" />
                Options
                <ChevronDown className="ml-2 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Upload className="mr-2 h-4 w-4" />
                Import
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Printer className="mr-2 h-4 w-4" />
                Print
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* --- WRAP THE ADD BUTTON WITH THE MODAL TRIGGER --- */}
          <AddAdvisorModal>
            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white font-medium border-none shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Contact
            </Button>
          </AddAdvisorModal>
          {/* -------------------------------------------------- */}

        </div>
      </div>

      {/* --- Main Content Layout --- */}
      <div className="flex flex-1 flex-col gap-6 lg:flex-row">

        {/* LEFT COLUMN: Data Table */}
        {/* UPDATED: bg-zinc-50 for off-white light mode */}
        <div className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 shadow-sm dark:border-white/10 dark:bg-zinc-900/50 overflow-hidden">

          {/* Table Header Row */}
          <div className="grid grid-cols-12 gap-4 border-b border-zinc-200 bg-zinc-100/50 px-4 py-3 text-sm font-medium text-zinc-500 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-400">
            <div className="col-span-1 flex items-center justify-center">
              <Checkbox
                checked={selectedContacts.size === DUMMY_CONTACTS.length && DUMMY_CONTACTS.length > 0}
                onCheckedChange={handleToggleSelectAll}
                aria-label="Select all"
              />
            </div>
            <div className="col-span-3">Name</div>
            <div className="col-span-2">Phone</div>
            <div className="col-span-3">Email</div>
            <div className="col-span-3">Tags</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-zinc-200 dark:divide-white/10">
            {sortedContacts.map((contact) => {
              const isSelected = selectedContacts.has(contact.id);
              return (
                <div
                  key={contact.id}
                  className={`grid grid-cols-12 gap-4 px-4 py-3 text-sm items-center transition-colors cursor-pointer ${isSelected ? 'bg-blue-50 dark:bg-blue-900/10' : 'hover:bg-zinc-50 dark:hover:bg-white/5'}`}
                  onClick={() => handleToggleSelect(contact.id)}
                >
                  <div className="col-span-1 flex items-center justify-center">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleToggleSelect(contact.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${contact.name}`}
                    />
                  </div>
                  <div className="col-span-3 font-medium text-zinc-900 dark:text-zinc-200">{contact.name}</div>
                  <div className="col-span-2 text-zinc-600 dark:text-zinc-400">{contact.phone}</div>
                  <div className="col-span-3 text-zinc-600 dark:text-zinc-400">{contact.email}</div>
                  <div className="col-span-3 flex flex-wrap gap-1">
                    {contact.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getTagColor(tag)}`}>
                        {tag}
                      </span>
                    ))}
                    {contact.tags.length > 3 && (
                      <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-400">
                        +{contact.tags.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Sidebar (Tags & Import) */}
        <div className="w-full space-y-6 lg:w-80">

          {/* Tags Widget */}
          {/* UPDATED: bg-zinc-50 for off-white light mode */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 shadow-sm dark:border-white/10 dark:bg-zinc-900/50 p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
                <Tag className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                Tags
              </h3>
              <ManageTagsModal tags={availableTags} onTagsChange={setAvailableTags}>
                <button className="text-xs text-blue-600 hover:text-blue-500 dark:text-blue-400">Manage Tags</button>
              </ManageTagsModal>
            </div>
            <div className="flex flex-wrap gap-2">
              {availableTags.slice(0, 10).map((tag) => (
                <span key={tag} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getTagColor(tag)}`}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Import / Export Widget */}
          {/* UPDATED: bg-zinc-50 for off-white light mode */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 shadow-sm dark:border-white/10 dark:bg-zinc-900/50 overflow-hidden">
            <div className="bg-zinc-100/50 px-4 py-3 border-b border-zinc-200 dark:border-white/10 dark:bg-zinc-900/80">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Data Tools</h3>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-white/10">
              <button className="flex w-full items-center gap-3 p-4 text-left hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <Upload className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-zinc-900 dark:text-zinc-200">Import</div>
                  <div className="text-xs text-zinc-500">CSV, Excel, Outlook</div>
                </div>
              </button>

              <button className="flex w-full items-center gap-3 p-4 text-left hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400">
                  <Download className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-zinc-900 dark:text-zinc-200">Export</div>
                  <div className="text-xs text-zinc-500">Download CSV list</div>
                </div>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

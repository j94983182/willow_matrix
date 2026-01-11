"use client";

import React from "react";
import {
  Plus,
  Settings,
  Filter,
  Download,
  Upload,
  Tag,
  Search,
  Phone
} from "lucide-react";
import { useRouter } from "next/navigation";
import { contacts, TAGS, getTagColor, type Contact } from "@/data/contacts";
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





export default function AdvisorsPage() {
  const router = useRouter(); // Initialize router
  const { toast } = useToast();
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>(TAGS);

  // const handleManageTags = () => {
  //   toast({
  //     title: "Manage Tags",
  //     description: "This feature is coming soon!",
  //   });
  // };

  const handleToggleSelectAll = () => {
    if (selectedContacts.size === contacts.length) {
      setSelectedContacts(new Set());
    } else {
      setSelectedContacts(new Set(contacts.map(c => c.id)));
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
    if (!sortOrder) return contacts;
    return [...contacts].sort((a, b) => {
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
            {contacts.length}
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
                checked={selectedContacts.size === contacts.length && contacts.length > 0}
                onCheckedChange={handleToggleSelectAll}
                aria-label="Select all"
              />
            </div>
            <div className="col-span-3">Name</div>
            <div className="col-span-2">Phone</div>
            <div className="col-span-3">Email</div>
            <div className="col-span-2">Tags</div>
            <div className="col-span-1 text-right pr-4">Action</div>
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
                  <div className="col-span-1 flex justify-end">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-zinc-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/agents/voice?clientId=${contact.id}`);
                      }}
                      title="Call Client"
                    >
                      <Phone className="h-4 w-4" />
                    </Button>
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

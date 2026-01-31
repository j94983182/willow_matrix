"use client";

import { Cloud, FolderOpen, FileText, Image, Film, Music, HardDrive } from "lucide-react";

const MOCK_FILES = [
  { name: "Q1 Strategy Deck.pptx", type: "file", icon: FileText, size: "4.2 MB", modified: "Jan 28, 2026" },
  { name: "Project Photos", type: "folder", icon: FolderOpen, size: "—", modified: "Jan 25, 2026" },
  { name: "Budget 2026.xlsx", type: "file", icon: FileText, size: "1.8 MB", modified: "Jan 22, 2026" },
  { name: "Team Headshots", type: "folder", icon: Image, size: "—", modified: "Jan 20, 2026" },
  { name: "Meeting Recording.mp4", type: "file", icon: Film, size: "245 MB", modified: "Jan 18, 2026" },
  { name: "Brand Guidelines.pdf", type: "file", icon: FileText, size: "12.4 MB", modified: "Jan 15, 2026" },
  { name: "Presentations", type: "folder", icon: FolderOpen, size: "—", modified: "Jan 12, 2026" },
  { name: "Podcast Draft.mp3", type: "file", icon: Music, size: "38 MB", modified: "Jan 10, 2026" },
];

export default function MailOneDrive() {
  return (
    <div
      className="flex w-full bg-background overflow-hidden -mx-6 -mb-6"
      style={{ height: "calc(100vh - var(--hh, 48px) - 1.5rem)" }}
    >
      <div className="flex-1 flex flex-col bg-card rounded-xl m-2 min-w-0">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Cloud className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground">OneDrive</h1>
              <p className="text-[11px] text-muted-foreground/60">My files</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground/60">
            <HardDrive className="w-3.5 h-3.5" />
            <span>4.2 GB of 15 GB used</span>
          </div>
        </div>

        {/* File list header */}
        <div className="flex items-center gap-4 px-6 py-2 border-t border-border/10 text-[10px] font-medium text-muted-foreground/50 uppercase tracking-wider">
          <span className="flex-1">Name</span>
          <span className="w-24 text-right">Size</span>
          <span className="w-32 text-right">Modified</span>
        </div>

        {/* Files */}
        <div className="flex-1 overflow-y-auto">
          {MOCK_FILES.map((file) => {
            const Icon = file.icon;
            return (
              <div key={file.name} className="flex items-center gap-4 px-6 py-2.5 hover:bg-muted/30 transition-colors cursor-pointer border-t border-border/5">
                <Icon className={`w-4 h-4 shrink-0 ${file.type === 'folder' ? 'text-amber-500' : 'text-blue-500'}`} />
                <span className="flex-1 text-sm text-foreground truncate">{file.name}</span>
                <span className="w-24 text-right text-[11px] text-muted-foreground/50">{file.size}</span>
                <span className="w-32 text-right text-[11px] text-muted-foreground/50">{file.modified}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

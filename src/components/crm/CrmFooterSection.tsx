
"use client";

import * as React from "react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { ChevronRight } from "lucide-react";


export default function CrmFooterSection({ firm }: { firm: any, custodians: string[] }) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const miscFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleCardClick = () => {
    fileInputRef.current?.click();
  };

  const handleMiscCardClick = () => {
    miscFileInputRef.current?.click();
  };

  // Dummy handler for file uploads
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      console.log("Selected file:", file.name);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">

      {/* Column 1 — Firm Documents */}
      <Card
        className="bg-card border border-border/10 rounded-xl hover:bg-muted/30 transition-colors cursor-pointer"
        onClick={handleCardClick}
      >
        <CardContent className="flex flex-col items-center justify-center h-full p-6">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex items-center text-foreground">
            <h2 className="text-xl font-semibold">{firm?.firmInfo?.ip} Documents</h2>
            <ChevronRight className="ml-2 h-6 w-6" />
          </div>
        </CardContent>
      </Card>

      {/* Column 2 — Misc Documents */}
      <Card
        className="bg-card border border-border/10 rounded-xl hover:bg-muted/30 transition-colors cursor-pointer"
        onClick={handleMiscCardClick}
      >
        <CardContent className="flex flex-col items-center justify-center h-full p-6">
          <input
            type="file"
            ref={miscFileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex items-center text-foreground">
            <h2 className="text-xl font-semibold">Misc Documents</h2>
            <ChevronRight className="ml-2 h-6 w-6" />
          </div>
        </CardContent>
      </Card>

    </div>
  );
}

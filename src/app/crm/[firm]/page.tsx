
"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { firmDetails } from "@/data/firms";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import CrmFooterSection from "@/components/crm/CrmFooterSection";
import { ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";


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

export default function FirmProfile() {
  const { firm } = useParams();
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [resetOption, setResetOption] = useState("unlock");
  const [otpChannel, setOtpChannel] = useState("email");

  const openResetModal = (user: any) => {
    setSelectedUser(user);
    setResetModalOpen(true);
    setResetOption("unlock");
  };

  const decoded = decodeURIComponent(firm as string);
  const data = firmDetails[decoded as keyof typeof firmDetails];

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
      <div className="mb-10">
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


      {/* Firm */}
      <div className="bg-card p-6 rounded-2xl border border-border mt-1">
        <div className="grid grid-cols-7 font-semibold text-muted-foreground pb-3 border-b border-border">
          <div>CRD</div>
          <div>Phone</div>
          <div>Street</div>
          <div>City</div>
          <div>State</div>
          <div>Zip</div>
          <div>Email</div>
        </div>
        <div className="grid grid-cols-7 py-3">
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
          <div>{data.firmInfo.email}</div>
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
                      onClick={() => openResetModal(member)}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5"
                    >
                      Reset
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
    </div>
  );
}

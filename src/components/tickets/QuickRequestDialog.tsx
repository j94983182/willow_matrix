'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useTicket } from '@/contexts/ticket-context';
import { Ticket } from '@/types/ticket';
import { Lock, ChevronDown, Search, X, Loader2, KeyRound, Monitor, Wifi, ShieldCheck } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

// Sample data for dev mode when Supabase is not configured
const SAMPLE_SANCTUARY_STAFF = [
  { id: '1', name: 'Sarah Mitchell', pin: '4521', source: 'sanctuary' as const },
  { id: '2', name: 'Michael Chen', pin: '7832', source: 'sanctuary' as const },
  { id: '3', name: 'Emily Rodriguez', pin: '2156', source: 'sanctuary' as const },
  { id: '4', name: 'David Thompson', pin: '9473', source: 'sanctuary' as const },
  { id: '5', name: 'Jennifer Williams', pin: '3698', source: 'sanctuary' as const },
  { id: '6', name: 'Robert Garcia', pin: '5124', source: 'sanctuary' as const },
  { id: '7', name: 'Amanda Johnson', pin: '8267', source: 'sanctuary' as const },
  { id: '8', name: 'Christopher Lee', pin: '1945', source: 'sanctuary' as const },
];

const SAMPLE_FIRM_STAFF = [
  { id: '101', name: 'James Smith', pin: '1007', source: 'firm_staff' as const },
  { id: '102', name: 'Maria Garcia', pin: '1014', source: 'firm_staff' as const },
  { id: '103', name: 'Robert Johnson', pin: '1021', source: 'firm_staff' as const },
  { id: '104', name: 'Lisa Davis', pin: '1028', source: 'firm_staff' as const },
  { id: '105', name: 'Michael Brown', pin: '1035', source: 'firm_staff' as const },
  { id: '106', name: 'Jennifer Wilson', pin: '1042', source: 'firm_staff' as const },
];

// Generate login ID from name: PPTQ + first letter of first name + first 3 letters of last name
const generateLoginId = (name: string | null | undefined): string => {
  if (!name) return "N/A";
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) {
    return "PPTQ" + name.substring(0, 4).toUpperCase();
  }
  const firstName = parts[0];
  const lastName = parts[parts.length - 1];
  const firstInitial = firstName.charAt(0).toUpperCase();
  const lastThree = lastName.substring(0, 3).toUpperCase();
  return `PPTQ${firstInitial}${lastThree}`;
};

type QuickRequestType = 'password_reset' | 'account_unlock' | 'software_access' | 'vpn_access' | 'permission_request';

interface QuickRequestConfig {
  type: QuickRequestType;
  title: string;
  icon: React.ReactNode;
  description: string;
}

interface ClientData {
  id: string;
  name: string;
  loginId?: string;
  pin?: string;
  source: 'firm_staff' | 'sanctuary';
}

const QUICK_REQUESTS: Record<QuickRequestType, QuickRequestConfig> = {
  password_reset: {
    type: 'password_reset',
    title: 'Password Reset',
    icon: <Lock className="h-4 w-4" />,
    description: 'Reset user password',
  },
  account_unlock: {
    type: 'account_unlock',
    title: 'Account Unlock',
    icon: <KeyRound className="h-4 w-4" />,
    description: 'Unlock a locked account',
  },
  software_access: {
    type: 'software_access',
    title: 'Software Access',
    icon: <Monitor className="h-4 w-4" />,
    description: 'Request access to applications',
  },
  vpn_access: {
    type: 'vpn_access',
    title: 'VPN Access',
    icon: <Wifi className="h-4 w-4" />,
    description: 'Request VPN/remote access setup',
  },
  permission_request: {
    type: 'permission_request',
    title: 'Permission Request',
    icon: <ShieldCheck className="h-4 w-4" />,
    description: 'Request system or folder permissions',
  },
};

export function QuickRequestDialog() {
  const [open, setOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<QuickRequestType | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<ClientData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { addTicket } = useTicket();
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async (query: string) => {
    const searchTerm = query.startsWith('@') ? query.slice(1) : query;

    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);
    try {
      // Search firm_staff
      const { data: firmData } = await supabase
        .from('firm_staff')
        .select('id, name, loginId, pin')
        .ilike('name', `%${searchTerm}%`)
        .limit(5);

      // Search sanctuary
      const { data: sanctuaryData } = await supabase
        .from('sanctuary')
        .select('id, name, loginId, pin')
        .ilike('name', `%${searchTerm}%`)
        .limit(5);

      const results: ClientData[] = [];

      if (firmData && firmData.length > 0) {
        results.push(
          ...firmData.map((item: any) => ({
            id: item.id,
            name: item.name,
            loginId: item.loginId,
            pin: item.pin,
            source: 'firm_staff' as const,
          }))
        );
      }

      if (sanctuaryData && sanctuaryData.length > 0) {
        results.push(
          ...sanctuaryData.map((item: any) => ({
            id: item.id,
            name: item.name,
            loginId: item.loginId,
            pin: item.pin,
            source: 'sanctuary' as const,
          }))
        );
      }

      // If no results from Supabase, use sample data (dev mode)
      if (results.length === 0) {
        const lowerSearch = searchTerm.toLowerCase();

        // Search sample sanctuary staff
        const matchingSanctuary = SAMPLE_SANCTUARY_STAFF.filter(s =>
          s.name.toLowerCase().includes(lowerSearch)
        ).slice(0, 5);

        // Search sample firm staff
        const matchingFirm = SAMPLE_FIRM_STAFF.filter(s =>
          s.name.toLowerCase().includes(lowerSearch)
        ).slice(0, 5);

        results.push(
          ...matchingSanctuary.map(s => ({ ...s, loginId: undefined })),
          ...matchingFirm.map(s => ({ ...s, loginId: undefined }))
        );
      }

      setSuggestions(results);
      setIsOpen(true);
    } catch (error) {
      console.error('Error searching clients:', error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);

    if (val.includes('@') || val.length > 0) {
      handleSearch(val);
    } else {
      setSuggestions([]);
      setIsOpen(false);
    }

    if (val === '') {
      setSelectedClient(null);
    }
  };

  const handleSelect = (client: ClientData) => {
    setSelectedClient(client);
    setInputValue(client.name);
    setIsOpen(false);
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedClient(null);
    setInputValue('');
    setSuggestions([]);
    setIsOpen(false);
  };

  const handleSubmit = () => {
    if (!selectedClient || !selectedRequest) return;

    setIsSubmitting(true);
    try {
      const config = QUICK_REQUESTS[selectedRequest];

      const description = `Client: ${selectedClient.name}
Source: ${selectedClient.source === 'firm_staff' ? 'Firm CRM' : 'Sanctuary CRM'}
Login ID: ${generateLoginId(selectedClient.name)}
PIN: ${selectedClient.pin || 'N/A'}`;

      const activityMessages: Record<QuickRequestType, string> = {
        password_reset: 'Created password reset request',
        account_unlock: 'Created account unlock request',
        software_access: 'Created software access request',
        vpn_access: 'Created VPN access request',
        permission_request: 'Created permission request',
      };

      const newTicket: Ticket = {
        id: `ASH-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
        title: config.title,
        description,
        clientName: selectedClient.name,
        accountNumber: 'N/A',
        status: 'Action Required',
        assignedTeam: 'Advisor Services',
        creator: 'You',
        owner: 'N/A',
        createdAt: new Date().toISOString(),
        transferHistory: [],
        activityLog: [{
          id: Math.random().toString(36).substr(2, 9),
          author: 'You',
          message: activityMessages[selectedRequest],
          timestamp: new Date().toISOString(),
          type: 'status_change'
        }]
      };

      addTicket(newTicket);

      toast({
        title: 'Success',
        description: `${config.title} submitted`,
        variant: 'success',
        duration: 3000,
      });
      setOpen(false);
      setSelectedRequest(null);
      setSelectedClient(null);
      setInputValue('');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Something went wrong',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSelectedRequest(null);
      setSelectedClient(null);
      setInputValue('');
      setSuggestions([]);
    }
    setOpen(newOpen);
  };

  if (!selectedRequest) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "flex items-center gap-1 text-xs transition-all duration-200",
              "text-muted-foreground font-semibold hover:text-foreground/80"
            )}
          >
            Quick Request
            <ChevronDown className="h-3 w-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {Object.entries(QUICK_REQUESTS).map(([key, config]) => (
            <DropdownMenuItem
              key={key}
              onClick={() => {
                setSelectedRequest(config.type);
                setOpen(true);
              }}
              className="flex flex-col items-start gap-1 cursor-pointer"
            >
              <span>{config.title}</span>
              <span className="text-xs text-muted-foreground">{config.description}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const config = QUICK_REQUESTS[selectedRequest];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {config.title} Request
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative" ref={wrapperRef}>
            <div className="relative">
              <Input
                value={inputValue}
                onChange={handleInputChange}
                placeholder="Search client name... (use @ to search)"
                className="pr-10 text-foreground"
                onFocus={() => inputValue && handleSearch(inputValue)}
              />

              {isLoading ? (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : inputValue ? (
                <div
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground p-1 hover:bg-muted/50 rounded-full transition-colors"
                  onClick={clearSelection}
                >
                  <X className="h-4 w-4" />
                </div>
              ) : (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                  <Search className="h-4 w-4 opacity-50" />
                </div>
              )}
            </div>

            {isOpen && suggestions.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-popover text-popover-foreground rounded-md border shadow-md overflow-hidden animate-in fade-in-0 zoom-in-95">
                <div className="p-1">
                  {suggestions.map((client) => (
                    <div
                      key={`${client.source}-${client.id}`}
                      className="flex flex-col px-3 py-2 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground cursor-pointer select-none"
                      onClick={() => handleSelect(client)}
                    >
                      <span className="font-medium">{client.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {client.source === 'firm_staff' ? 'Firm CRM' : 'Sanctuary CRM'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {selectedClient && (
            <div className="p-3 bg-muted/50 rounded-lg space-y-2">
              <div className="text-sm">
                <span className="font-semibold">Selected:</span> {selectedClient.name}
              </div>
              <div className="text-sm text-muted-foreground">
                <div>Login ID: <span className="font-mono">{generateLoginId(selectedClient.name)}</span></div>
                <div>PIN: <span className="font-mono">{selectedClient.pin || 'N/A'}</span></div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="text-foreground border-border"
            onClick={() => {
              setSelectedRequest(null);
              handleOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedClient || isSubmitting}
            className={selectedClient ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20 hover:border-emerald-500/30" : ""}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

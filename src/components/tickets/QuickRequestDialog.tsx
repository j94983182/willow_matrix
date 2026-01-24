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
import { createTicket, type CreateTicketData } from '@/app/actions/ticket-actions';
import { useToast } from '@/hooks/use-toast';
import { Lock, ChevronDown, Search, X, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

type QuickRequestType = 'password_reset';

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
    description: 'Submit a password reset request to Advisor Services',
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
      const { data: firmData, error: firmError } = await supabase
        .from('firm_staff')
        .select('id, name, loginId, pin')
        .ilike('name', `%${searchTerm}%`)
        .limit(5);

      // Search sanctuary
      const { data: sanctuaryData, error: sanctuaryError } = await supabase
        .from('sanctuary')
        .select('id, name, loginId, pin')
        .ilike('name', `%${searchTerm}%`)
        .limit(5);

      const results: ClientData[] = [];

      if (firmData) {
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

      if (sanctuaryData) {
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

  const handleSubmit = async () => {
    if (!selectedClient || !selectedRequest) return;

    setIsSubmitting(true);
    try {
      const config = QUICK_REQUESTS[selectedRequest];

      const description = `Client: ${selectedClient.name}
Source: ${selectedClient.source === 'firm_staff' ? 'Firm CRM' : 'Sanctuary CRM'}
Login ID: ${selectedClient.loginId || 'N/A'}
PIN: ${selectedClient.pin || 'N/A'}`;

      const ticketData: CreateTicketData = {
        title: config.title,
        description,
        clientName: selectedClient.name,
        status: 'Open',
        assignedTeam: 'Advisor Services',
      };

      const result = await createTicket(ticketData);

      if (result.success) {
        toast({
          title: 'Success',
          description: `${config.title} request submitted to Advisor Services`,
        });
        setOpen(false);
        setSelectedRequest(null);
        setSelectedClient(null);
        setInputValue('');
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error,
        });
      }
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
          <Button variant="outline">
            Quick Request
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {Object.entries(QUICK_REQUESTS).map(([key, config]) => (
            <DropdownMenuItem
              key={key}
              onClick={() => {
                setSelectedRequest(config.type);
                setOpen(true);
              }}
              className="flex items-center gap-2"
            >
              {config.icon}
              <div className="flex flex-col gap-1">
                <span>{config.title}</span>
                <span className="text-xs text-muted-foreground">{config.description}</span>
              </div>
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
          <DialogTitle className="flex items-center gap-2">
            {config.icon}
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
                className="pr-10"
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
                <div>Login ID: <span className="font-mono">{selectedClient.loginId || 'N/A'}</span></div>
                <div>PIN: <span className="font-mono">{selectedClient.pin || 'N/A'}</span></div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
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
          >
            {isSubmitting ? 'Submitting...' : 'Submit Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

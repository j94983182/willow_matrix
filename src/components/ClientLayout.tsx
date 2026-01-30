"use client";

import { useState, useEffect } from "react";
import { getAuth, onAuthStateChanged, User, signOut } from "firebase/auth";
import { app } from "@/lib/firebase";
import { RightSidebar } from "@/components/RightSidebar";
import Login from "@/components/Login";
import AppShell from "./AppShell";

import { SidebarProvider, useSidebar } from "@/contexts/sidebar-context";
import { SettingsProvider, useSettings } from "@/contexts/settings-context";

import { useToast } from "@/hooks/use-toast";
import { AnimatePresence, motion } from "framer-motion";

// Inner component to consume the context
function ClientLayoutContent({ children }: { children: React.ReactNode }) {
  const { isOpen, toggle } = useSidebar();
  const { showClipboardNotifications } = useSettings();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If Firebase isn't configured, use mock user for local dev
    if (!app) {
      console.warn('Firebase not configured - using dev mode');
      const loggedOut = sessionStorage.getItem('dev_logged_out');
      if (loggedOut) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser({ uid: 'dev-user', email: 'dev@localhost' } as User);
      setLoading(false);
      document.cookie = "auth_token=1; path=/; max-age=2592000; SameSite=Strict";
      return;
    }

    const auth = getAuth(app);
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        // Set a simple auth cookie available to middleware
        // Using strict sameSite for security.
        document.cookie = "auth_token=1; path=/; max-age=2592000; SameSite=Strict";
      } else {
        // Clear cookie on logout
        document.cookie = "auth_token=; path=/; max-age=0; SameSite=Strict";
      }
    });
    return () => unsubscribe();
  }, []);

  // Auto-copy selection
  useEffect(() => {
    console.log("Auto-copy effect registered", { showClipboardNotifications });
    const handleMouseUp = (e: MouseEvent) => {
      console.log('Global mouseup detected', e.target);
      let text = "";
      const selection = window.getSelection();

      // Check standard selection
      if (selection && selection.toString().trim().length > 0) {
        text = selection.toString().trim();
        console.log('Selection found (window):', text);
      } else {
        // Fallback for inputs/textareas
        const activeElement = document.activeElement as HTMLInputElement | HTMLTextAreaElement;
        // Check if the user clicked inside an input (e.target) even if activeElement isn't fully updated yet?
        // Usually activeElement is reliable on mouseup.
        if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
          const start = activeElement.selectionStart;
          const end = activeElement.selectionEnd;
          if (activeElement.value && start !== null && end !== null && start !== end) {
            text = activeElement.value.substring(start, end).trim();
            console.log('Selection found (input):', text);
          }
        }
      }

      if (text && text.length > 0) {
        if (!navigator.clipboard) {
          console.error("Clipboard API not available!");
          return;
        }

        navigator.clipboard.writeText(text).then(() => {
          console.log('Copied to clipboard successfully:', text);
          if (showClipboardNotifications) {
            console.log("Showing toast...");
            toast({
              description: (
                <div className="font-bold">
                  Copied to clipboard
                </div>
              ),
              duration: 1500,
              className: "rounded-full bg-foreground text-background w-fit px-4 py-2 border-none shadow-lg flex justify-center items-center h-8"
            });
          } else {
            console.log("Notifications disabled in settings");
          }
        }).catch((err) => {
          console.error("Failed to copy: ", err);
        });
      }
    };

    document.addEventListener("mouseup", handleMouseUp, true);
    return () => document.removeEventListener("mouseup", handleMouseUp, true);
  }, [showClipboardNotifications, toast]);

  // Auto-paste on double click
  useEffect(() => {
    console.log("Auto-paste effect registered");
    const handleDoubleClick = async (e: MouseEvent) => {
      console.log('Global dblclick detected', e.target);
      const target = e.target as HTMLElement;

      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
      const isContentEditable = target.isContentEditable;

      // Only apply to writable inputs or contenteditable elements
      if (
        (isInput && !(target as HTMLInputElement).readOnly && !(target as HTMLInputElement).disabled) ||
        isContentEditable
      ) {
        console.log("Target is writable (input or contenteditable)");

        try {
          const text = await navigator.clipboard.readText();
          console.log('Read from clipboard:', text);
          if (text) {
            if (isInput) {
              const input = target as HTMLInputElement | HTMLTextAreaElement;
              const start = input.selectionStart || 0;
              const end = input.selectionEnd || 0;

              input.setRangeText(text, start, end, 'end');
              input.dispatchEvent(new Event('input', { bubbles: true }));
            } else if (isContentEditable) {
              // For contenteditable, we can generally simple focus and execCommand, 
              // or let the logical cursor position handle it.
              // However, double click selects a word. We want to replace that word.
              // The selection should already be made by the double click.

              // We use execCommand 'insertText' which replaces the current selection
              document.execCommand('insertText', false, text);
            }

            if (showClipboardNotifications) {
              toast({
                description: (
                  <div className="font-bold">
                    Pasted
                  </div>
                ),
                duration: 1000,
                className: "rounded-full bg-foreground text-background w-fit px-4 py-2 border-none shadow-lg flex justify-center items-center h-8"
              });
            }
          }
        } catch (err) {
          console.error("Failed to paste: ", err);
        }
      } else {
        console.log("Target is NOT a writable input", target.tagName, "isContentEditable:", target.isContentEditable);
      }
    };

    document.addEventListener("dblclick", handleDoubleClick, true);
    return () => document.removeEventListener("dblclick", handleDoubleClick, true);
  }, [showClipboardNotifications, toast]);

  // 1. Loading State
  if (loading) return <div className="h-screen w-full bg-black flex items-center justify-center text-zinc-500">Loading Matrix...</div>;

  return (
    <div className="flex min-h-screen bg-background">
      {!user ? (
        <div className="absolute inset-0 z-50">
          <Login />
        </div>
      ) : (
        <div className="relative min-h-screen w-screen">
          {/* AppShell handles its own layout and sidebars */}
          {children}

          {/* Right Sidebar is always absolute/fixed relative to this container */}
          <RightSidebar
            isOpen={isOpen}
            onToggle={toggle}
          />
        </div>
      )}
    </div>
  );
}

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <SettingsProvider>
        <ClientLayoutContent>{children}</ClientLayoutContent>
      </SettingsProvider>
    </SidebarProvider>
  );
}

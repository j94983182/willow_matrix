
"use client";

import { useState, useEffect } from "react";
import { getAuth, onAuthStateChanged, User, signOut } from "firebase/auth";
import { app } from "@/lib/firebase";
import { RightSidebar } from "@/components/RightSidebar";
import Login from "@/components/Login";
import AppShell from "./AppShell";

import { SidebarProvider, useSidebar } from "@/contexts/sidebar-context";
import { SettingsProvider, useSettings } from "@/contexts/settings-context";

// Inner component to consume the context
function ClientLayoutContent({ children }: { children: React.ReactNode }) {
  const { isOpen, toggle } = useSidebar();
  const { showClipboardNotifications } = useSettings();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    const handleMouseUp = () => {
      const selection = window.getSelection();
      const text = selection ? selection.toString().trim() : "";

      if (text && text.length > 0) {
        navigator.clipboard.writeText(text).then(() => {
          if (showClipboardNotifications) {
            toast.custom((t) => (
              <div className="bg-foreground text-background px-4 py-2 rounded-full shadow-lg text-xs font-bold whitespace-nowrap w-fit">
                Copied to clipboard
              </div>
            ), { duration: 1500 });
          }
        }).catch(() => {
          // Ignore clipboard errors
        });
      }
    };

    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [showClipboardNotifications]);

  // Auto-paste on double click
  useEffect(() => {
    const handleDoubleClick = async (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Only apply to writable inputs
      if (
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
        !(target as HTMLInputElement).readOnly &&
        !(target as HTMLInputElement).disabled
      ) {
        // Prevent default double-click selection if we are pasting? 
        // Actually letting it select the word and then replacing it is probably better UI for "replace this word"
        // But if user wants to paste *at* cursor, dblclick might select a word they didn't mean to.
        // However, standard text editing double click = select word.
        // If they double click empty space, it just places cursor.
        // Let's assume standard behavior: dblclick select -> paste replaces selection.

        const input = target as HTMLInputElement | HTMLTextAreaElement;
        try {
          const text = await navigator.clipboard.readText();
          if (text) {
            const start = input.selectionStart || 0;
            const end = input.selectionEnd || 0;

            input.setRangeText(text, start, end, 'end');
            input.dispatchEvent(new Event('input', { bubbles: true }));

            if (showClipboardNotifications) {
              toast.custom((t) => (
                <div className="bg-foreground text-background px-4 py-2 rounded-full shadow-lg text-xs font-bold whitespace-nowrap w-fit">
                  Pasted
                </div>
              ), { duration: 1000 });
            }
          }
        } catch (err) {
          // ignore read errors (e.g. empty clipboard or permission denied)
        }
      }
    };

    document.addEventListener("dblclick", handleDoubleClick);
    return () => document.removeEventListener("dblclick", handleDoubleClick);
  }, [showClipboardNotifications]);

  // 1. Loading State
  if (loading) return <div className="h-screen w-full bg-black flex items-center justify-center text-zinc-500">Loading Matrix...</div>;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div
            key="login"
            className="absolute inset-0 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0, filter: "blur(20px)", transition: { duration: 1.0, ease: "easeIn" } }}
          >
            <Login />
          </motion.div>
        ) : (
          <motion.div
            key="app"
            className="relative h-screen w-screen"
            initial={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 1.0, delay: 0.5 }}
          >
            {/* AppShell handles its own layout and sidebars */}
            {children}

            {/* Right Sidebar is always absolute/fixed relative to this container */}
            <RightSidebar
              isOpen={isOpen}
              onToggle={toggle}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
import { AnimatePresence, motion } from "framer-motion";

import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <SettingsProvider>
        <ClientLayoutContent>{children}</ClientLayoutContent>
      </SettingsProvider>
      <Toaster />
    </SidebarProvider>
  );
}

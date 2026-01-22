
"use client";

import { useState, useEffect } from "react";
import { getAuth, onAuthStateChanged, User, signOut } from "firebase/auth";
import { app } from "@/lib/firebase";
import { RightSidebar } from "@/components/RightSidebar";
import Login from "@/components/Login";
import AppShell from "./AppShell";

import { SidebarProvider, useSidebar } from "@/contexts/sidebar-context";

// Inner component to consume the context
function ClientLayoutContent({ children }: { children: React.ReactNode }) {
  const { isOpen, toggle } = useSidebar();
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
            className="flex h-full w-full"
            initial={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 1.0, delay: 0.5 }}
          >
            {/* Main Content Area */}
            <div className="relative flex-1 flex flex-col overflow-y-auto overflow-x-hidden">
              <div
                className={`
                    flex-1 transition-all duration-300 ease-in-out
                    ${isOpen ? "mr-96" : "mr-0"}
                  `}
              >
                {children}
              </div>
            </div>

            {/* Right Sidebar */}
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

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <ClientLayoutContent>{children}</ClientLayoutContent>
      <Toaster />
    </SidebarProvider>
  );
}

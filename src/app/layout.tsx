
import './globals.css';
import { fontSans, fontMono, fontGeist, fontDM, fontCarlito } from "./fonts";
import * as React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/auth-context";
import { NavigationProvider } from '@/contexts/navigation-context';
import { ThemeProvider } from '@/components/theme-provider';
import { TicketProvider } from '@/contexts/ticket-context';
import AppShell from '@/components/AppShell';
import { ClientLayout } from "@/components/ClientLayout";
import Image from 'next/image';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Matrix',
  description: 'Matrix CRM & Ticket System',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontSans.variable} ${fontMono.variable} ${fontGeist.variable} ${fontDM.variable} ${fontCarlito.variable}`} suppressHydrationWarning>
      <head />
      <body className="bg-black text-zinc-100" suppressHydrationWarning>
        <ClientLayout>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <AuthProvider>
              <NavigationProvider>
                <TicketProvider>
                  <TooltipProvider delayDuration={0}>
                    <AppShell>{children}</AppShell>
                    <Toaster />
                  </TooltipProvider>
                </TicketProvider>
              </NavigationProvider>
            </AuthProvider>
          </ThemeProvider>
        </ClientLayout>
      </body>
    </html>
  );
}

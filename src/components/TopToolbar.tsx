
"use client";

import React from 'react';
import Link from 'next/link';
import { LogIn, LogOut, Loader2, MessageSquare } from 'lucide-react';
import { SIcon } from '@/components/icons';
import FullscreenToggle from './chrome/FullscreenToggle';
import { ThemeToggle } from './theme-toggle';
import { ProfileMenu } from './ProfileMenu';
import { Button } from './ui/button';
import { useAuth } from '@/contexts/auth-context';

export function TopToolbar() {
  const { user, isLoading, signInWithGoogleAndGetGmailToken, signOutGoogle } = useAuth();

  return (
    <header className="flex h-full w-full items-center gap-3 px-4">
      {/* LEFT CLUSTER */}
      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/dashboard"
          aria-label="Go to dashboard home"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-accent"
        >
          <SIcon className="w-7 h-7" />
        </Link>
      </div>

      {/* RIGHT CLUSTER — STAYS AT FAR RIGHT */}
      <div className="ml-auto flex items-center gap-2">
        <Link href="/feedback" passHref>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Submit Feedback"
            title="Submit Feedback"
            className="h-9 w-9 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
        </Link>
        <FullscreenToggle />
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  );
}

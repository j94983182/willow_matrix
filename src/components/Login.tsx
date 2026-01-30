"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { setPersistence, browserSessionPersistence, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SIcon } from "@/components/icons/SIcon";


import GlobeAnimation from "@/components/GlobeAnimation";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isFormFilled = email.length > 0 && password.length > 0;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      sessionStorage.removeItem('dev_logged_out');
      if (!auth) {
        // Dev mode: reload to re-enter with mock user
        window.location.href = '/';
        return;
      }
      await setPersistence(auth, browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      console.error(err);
      setError("Access Denied: Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-black text-white relative overflow-hidden">
      {/* --- BACKGROUND ANIMATION --- */}
      <GlobeAnimation className="opacity-60" />

      {/* --- HEADER --- */}
      <header className="absolute top-0 left-0 flex w-full items-center justify-between px-8 py-6 z-10 pointer-events-none">
        <div className="flex items-center gap-3">
          <SIcon className="h-8 w-8 text-white relative z-10" />
          <span className="text-xl font-bold tracking-tight text-white relative z-10">
            Matrix
          </span>
        </div>
      </header>

      {/* --- CENTERED CONTENT --- */}
      <div className="flex flex-1 items-center justify-center p-4 relative z-50 pointer-events-none">
        <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md p-8 shadow-2xl ring-1 ring-white/5 overflow-hidden pointer-events-auto">

          <div className="space-y-4 mb-8 text-center relative z-10">
            <h1 className="text-4xl font-bold tracking-tight text-white">
              Welcome
            </h1>
            <p className="text-sm text-zinc-400">
              Enter your credentials to access the <span className="text-white font-semibold">Matrix</span>.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6 relative z-10">
            <div className="space-y-2 relative z-10">
              <div className="relative group">
                <Input
                  type="email"
                  placeholder="Identity"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-white/50 focus-visible:border-white/50 transition-all duration-300 h-12 px-4 shadow-inner"
                  required
                />
              </div>
            </div>

            <div className="space-y-2 relative z-10">
              <div className="relative group">
                <Input
                  type="password"
                  placeholder="Passcode"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-white/50 focus-visible:border-white/50 transition-all duration-300 h-12 px-4 shadow-inner"
                  required
                />
              </div>
            </div>

            <div className="h-4 relative z-10">
              {error && (
                <p className="text-xs text-red-500 font-mono">
                  {error}
                </p>
              )}
            </div>

            <div className="relative z-10">
              <Button
                type="submit"
                disabled={loading}
                className={`relative w-full h-12 text-white font-semibold tracking-wide border overflow-hidden transition-all ${isFormFilled
                  ? 'bg-zinc-800 hover:bg-zinc-700 border-white/20'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-white/10'
                  }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    "Initialize Session"
                  )}
                </span>
              </Button>
            </div>
          </form>

          <div className="mt-8 pt-6 border-t border-white/5 text-center relative z-10">
            <p className="text-xs text-zinc-500 hover:text-zinc-400 transition-colors cursor-pointer">
              Forgot Password?
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

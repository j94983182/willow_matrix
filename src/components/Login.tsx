"use client";

import { useState } from "react";
import { setPersistence, browserSessionPersistence, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brain, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import InteractiveBackground from "./InteractiveBackground";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await setPersistence(auth, browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      console.error(err);
      setError("Access Denied: Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 10,
      },
    },
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-black text-white relative overflow-hidden">
      <InteractiveBackground />

      {/* --- HEADER --- */}
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="flex w-full items-center justify-between px-8 py-6 relative z-10"
      >
        <div className="flex items-center gap-3">
          <motion.div>
            <Brain className="h-8 w-8 text-white" />
          </motion.div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            Matrix
          </span>
        </div>
      </motion.header>

      {/* --- CENTERED CONTENT --- */}
      <div className="flex flex-1 items-center justify-center p-4 relative z-10">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="w-full max-w-sm rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl p-8 shadow-2xl ring-1 ring-white/5"
        >
          <motion.div variants={itemVariants} className="space-y-4 mb-8 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-white drop-shadow-lg">
              Welcome Back
            </h1>
            <p className="text-sm text-zinc-400">
              Enter your credentials to access the <span className="text-white font-semibold">Matrix</span>.
            </p>
          </motion.div>

          <form onSubmit={handleLogin} className="space-y-6">
            <motion.div variants={itemVariants} className="space-y-2">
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
            </motion.div>

            <motion.div variants={itemVariants} className="space-y-2">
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
            </motion.div>

            <motion.div variants={itemVariants} className="h-4">
              {error && (
                <motion.p
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-xs text-red-500 font-mono"
                >
                  {error}
                </motion.p>
              )}
            </motion.div>

            <motion.div variants={itemVariants}>
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-white text-black hover:bg-zinc-200 font-semibold tracking-wide border border-transparent shadow-lg shadow-white/10 active:scale-[0.98] transition-all"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Authenticating...</span>
                  </div>
                ) : (
                  "Initialize Session"
                )}
              </Button>
            </motion.div>
          </form>

          <motion.div variants={itemVariants} className="mt-8 pt-6 border-t border-white/5 text-center">
            <p className="text-xs text-zinc-600 hover:text-white transition-colors cursor-pointer">
              Forgot your passcode?
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

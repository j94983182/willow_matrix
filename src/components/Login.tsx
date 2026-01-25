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
  const isFormFilled = email.length > 0 && password.length > 0;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!auth) {
        setError("Firebase not configured");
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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0, filter: "blur(4px)" },
    visible: {
      y: 0,
      opacity: 1,
      filter: "blur(0px)",
      transition: {
        type: "spring",
        stiffness: 80,
        damping: 15,
        mass: 1,
      },
    },
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-black text-white relative overflow-hidden">
      <InteractiveBackground />

      {/* --- HEADER --- */}
      <motion.header
        initial={{ y: -50, opacity: 0, filter: "blur(10px)" }}
        animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="flex w-full items-center justify-between px-8 py-6 relative z-10"
      >
        <motion.div
          className="flex items-center gap-3"
          whileHover={{ scale: 1.05 }}
          transition={{ type: "spring", stiffness: 400, damping: 10 }}
        >
          <Brain className="h-8 w-8 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            Matrix
          </span>
        </motion.div>
      </motion.header>

      {/* --- CENTERED CONTENT --- */}
      <div className="flex flex-1 items-center justify-center p-4 relative z-50">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-black/85 p-8 shadow-2xl ring-1 ring-white/5 overflow-hidden"
        >

          {/* Animated gradient background */}
          <motion.div
            className="absolute inset-0 opacity-20 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.15, 0.25, 0.15] }}
            transition={{ delay: 0.5, duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/15 via-transparent to-blue-600/15 animate-gradient bg-[length:200%_200%]" />
          </motion.div>
          <motion.div variants={itemVariants} className="space-y-4 mb-8 text-center relative z-10">
            <motion.h1
              className="text-4xl font-bold tracking-tight text-white drop-shadow-lg"
              animate={{
                textShadow: [
                  "0 0 20px rgba(255,255,255,0)",
                  "0 0 20px rgba(157,78,221,0.5)",
                  "0 0 20px rgba(255,255,255,0)"
                ]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                repeatDelay: 2
              }}
            >
              Welcome Back
            </motion.h1>
            <p className="text-sm text-zinc-400">
              Enter your credentials to access the <span className="text-white font-semibold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">Matrix</span>.
            </p>
          </motion.div>

          <form onSubmit={handleLogin} className="space-y-6 relative z-10">
            <motion.div variants={itemVariants} className="space-y-2 relative z-10">
              <div className="relative group">
                <Input
                  type="email"
                  placeholder="Identity"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-white/50 focus-visible:border-white/50 focus-visible:shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all duration-300 h-12 px-4 shadow-inner"
                  required
                />
                <motion.div
                  className="absolute inset-0 rounded-md bg-gradient-to-r from-purple-500/15 to-blue-500/15 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none blur-md"
                  animate={{
                    opacity: [0, 0.05, 0]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />
              </div>
            </motion.div>

            <motion.div variants={itemVariants} className="space-y-2 relative z-10">
              <div className="relative group">
                <Input
                  type="password"
                  placeholder="Passcode"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-white/50 focus-visible:border-white/50 focus-visible:shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all duration-300 h-12 px-4 shadow-inner"
                  required
                />
                <motion.div
                  className="absolute inset-0 rounded-md bg-gradient-to-r from-purple-500/15 to-blue-500/15 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none blur-md"
                  animate={{
                    opacity: [0, 0.05, 0]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.5
                  }}
                />
              </div>
            </motion.div>

            <motion.div variants={itemVariants} className="h-4 relative z-10">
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

            <motion.div variants={itemVariants} className="relative z-10">
              <motion.div
                animate={{
                  y: [0, -2, 0]
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1
                }}
              >
                <Button
                  type="submit"
                  disabled={loading}
                  className={`relative w-full h-12 text-white font-semibold tracking-wide border overflow-hidden group active:scale-[0.98] transition-all ${
                    isFormFilled
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 border-transparent'
                      : 'bg-zinc-700 hover:bg-zinc-600 border-white/10'
                  }`}
                >
                  {/* Glow effect - active when form is filled */}
                  {isFormFilled && (
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-purple-400 to-blue-400 opacity-0 group-hover:opacity-75 blur-lg transition-opacity duration-300"
                      animate={{
                        opacity: [0.3, 0.6, 0.3]
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                    />
                  )}

                  {/* Subtle highlight for empty form */}
                  {!isFormFilled && (
                    <motion.div
                      className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 blur-lg transition-opacity duration-300"
                      animate={{
                        opacity: [0, 0.05, 0]
                      }}
                      transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                    />
                  )}

                  {/* Button content */}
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
              </motion.div>
            </motion.div>
          </form>

          <motion.div variants={itemVariants} className="mt-8 pt-6 border-t border-white/5 text-center relative z-10">
            <p className="text-xs text-white hover:text-white transition-colors cursor-pointer">
              Forgot Password?
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

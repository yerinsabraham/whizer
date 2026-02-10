"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SignupForm from "@/components/auth/SignupForm";
import LoginForm from "@/components/auth/LoginForm";

export default function SignupPage() {
  const [mode, setMode] = useState<"signup" | "login">("signup");

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Purple glow — top center */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px] opacity-[0.12] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse, rgba(86,229,164,0.6) 0%, transparent 70%)",
        }}
      />
      {/* Silver glow — bottom right */}
      <div
        className="absolute bottom-0 right-0 w-[400px] h-[400px] opacity-[0.08] pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(192,192,192,0.8) 0%, transparent 70%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-5 py-16">
        {/* Header */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-[#56E5A4] text-sm font-semibold tracking-wide uppercase mb-3">
            Whizer
          </p>
          <h1 className="text-[28px] md:text-[34px] font-bold text-white leading-snug">
            Welcome to Whizer —
            <br />
            Payments, Redefined.
          </h1>
          <p className="text-[#9a9a9a] text-[15px] mt-3 max-w-sm mx-auto leading-relaxed">
            Set the pace for seamless transfers with a quick sign-up.
          </p>
        </motion.div>

        {/* Mode Toggle */}
        <motion.div
          className="flex w-full max-w-md bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-[rgba(192,192,192,0.15)] rounded-full p-1 mb-8"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <button
            onClick={() => setMode("signup")}
            className={`flex-1 py-3 text-sm font-semibold rounded-full transition-all duration-300 ${
              mode === "signup"
                ? "bg-gradient-to-br from-[rgba(192,192,192,0.2)] to-[rgba(86,229,164,0.15)] text-white shadow-sm border border-[rgba(192,192,192,0.2)]"
                : "text-[#9a9a9a] hover:text-white"
            }`}
          >
            Create Account
          </button>
          <button
            onClick={() => setMode("login")}
            className={`flex-1 py-3 text-sm font-semibold rounded-full transition-all duration-300 ${
              mode === "login"
                ? "bg-gradient-to-br from-[rgba(192,192,192,0.2)] to-[rgba(86,229,164,0.15)] text-white shadow-sm border border-[rgba(192,192,192,0.2)]"
                : "text-[#9a9a9a] hover:text-white"
            }`}
          >
            Log In
          </button>
        </motion.div>

        {/* Form */}
        <AnimatePresence mode="wait">
          {mode === "signup" ? (
            <motion.div
              key="signup"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-md"
            >
              <SignupForm />
            </motion.div>
          ) : (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-md"
            >
              <LoginForm />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Link */}
        <motion.p
          className="mt-8 text-sm text-[rgba(255,255,255,0.4)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button
                onClick={() => setMode("login")}
                className="text-[#56E5A4] hover:underline font-medium"
              >
                Log In
              </button>
            </>
          ) : (
            <>
              Don&apos;t have an account?{" "}
              <button
                onClick={() => setMode("signup")}
                className="text-[#56E5A4] hover:underline font-medium"
              >
                Sign Up
              </button>
            </>
          )}
        </motion.p>
      </div>
    </main>
  );
}

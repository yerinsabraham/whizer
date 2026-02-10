"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import LoginForm from "@/components/auth/LoginForm";
import SignupForm from "@/components/auth/SignupForm";
import Button from "@/components/ui/Button";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Background gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, #050505 0%, #0B0B0B 50%, #15181C 100%)",
        }}
      />

      {/* Subtle radial glow */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-[0.08]"
        style={{
          background: "radial-gradient(circle, rgba(86,229,164,0.4) 0%, transparent 70%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 py-12">
        {/* Header */}
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-3xl md:text-4xl font-semibold mb-3 leading-tight">
            Welcome Back to
            <br />
            <span className="text-foreground">Whizer.</span>
          </h1>
          <p className="text-[rgba(255,255,255,0.68)] text-base md:text-lg max-w-md mx-auto">
            Log in to continue your seamless payment experience.
          </p>
        </motion.div>

        {/* Mode Toggle */}
        <motion.div
          className="flex gap-3 mb-10 w-full max-w-md"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <Button
            variant={mode === "signup" ? "metallic" : "ghost"}
            size="lg"
            fullWidth
            onClick={() => setMode("signup")}
          >
            Create Account
          </Button>
          <Button
            variant={mode === "login" ? "metallic" : "ghost"}
            size="lg"
            fullWidth
            onClick={() => setMode("login")}
          >
            Log In
          </Button>
        </motion.div>

        {/* Form */}
        {mode === "login" ? <LoginForm /> : <SignupForm />}

        {/* Bottom Link */}
        <motion.p
          className="mt-8 text-sm text-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {mode === "login" ? (
            <>
              Don&apos;t have an account?{" "}
              <button
                onClick={() => setMode("signup")}
                className="text-success hover:underline font-medium"
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                onClick={() => setMode("login")}
                className="text-success hover:underline font-medium"
              >
                Log In
              </button>
            </>
          )}
        </motion.p>
      </div>
    </main>
  );
}

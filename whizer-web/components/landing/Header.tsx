"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

export default function Header() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-[rgba(0,0,0,0.5)] backdrop-blur-2xl border-b border-[rgba(192,192,192,0.1)] shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
          : "bg-transparent"
      }`}
    >
      <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <button
          onClick={() => router.push("/")}
          className="text-xl font-bold text-white tracking-tight"
        >
          Whizer
        </button>

        {/* Nav Links — desktop only */}
        <div className="hidden md:flex items-center gap-8">
          <a
            href="#features"
            className="text-[#9a9a9a] hover:text-white transition-colors text-sm font-medium"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="text-[#9a9a9a] hover:text-white transition-colors text-sm font-medium"
          >
            How it Works
          </a>
        </div>

        {/* Auth Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/login")}
          >
            Log In
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push("/signup")}
          >
            Sign Up
          </Button>
        </div>
      </nav>
    </header>
  );
}

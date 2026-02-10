"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-[rgba(192,192,192,0.1)] py-12 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="grid md:grid-cols-4 gap-10 mb-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="text-lg font-bold text-white mb-2">Whizer</div>
            <p className="text-[rgba(255,255,255,0.45)] text-sm leading-relaxed max-w-xs">
              AI-powered payment platform. Send money as naturally as speaking.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-white text-sm font-semibold mb-4">Product</h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/signup" className="text-[rgba(255,255,255,0.45)] hover:text-white transition-colors text-sm">
                  Sign Up
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-[rgba(255,255,255,0.45)] hover:text-white transition-colors text-sm">
                  Log In
                </Link>
              </li>
              <li>
                <a href="#features" className="text-[rgba(255,255,255,0.45)] hover:text-white transition-colors text-sm">
                  Features
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-white text-sm font-semibold mb-4">Legal</h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/privacy" className="text-[rgba(255,255,255,0.45)] hover:text-white transition-colors text-sm">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-[rgba(255,255,255,0.45)] hover:text-white transition-colors text-sm">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a
                  href="mailto:sarah@whizer.io"
                  className="text-[rgba(255,255,255,0.45)] hover:text-white transition-colors text-sm"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider + bottom */}
        <div className="pt-8 border-t border-[rgba(192,192,192,0.08)] flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[rgba(255,255,255,0.3)] text-xs">
            &copy; 2026 Whizer. All rights reserved.
          </p>
          <div className="flex gap-6">
            {["Twitter", "Instagram", "LinkedIn"].map((platform) => (
              <a
                key={platform}
                href={`https://${platform.toLowerCase()}.com/${platform === "LinkedIn" ? "company/" : ""}whizer`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[rgba(255,255,255,0.3)] hover:text-[rgba(255,255,255,0.6)] transition-colors text-xs"
              >
                {platform}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

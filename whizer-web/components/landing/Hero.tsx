"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

export default function Hero() {
  const router = useRouter();

  return (
    <section className="relative min-h-screen flex items-center justify-center px-6 pt-28 pb-20 overflow-hidden">
      {/* Content */}
      <div className="relative z-10 max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[rgba(86,229,164,0.08)] border border-[rgba(86,229,164,0.2)] mb-8">
            <div className="w-1.5 h-1.5 rounded-full bg-[#56E5A4] animate-pulse" />
            <span className="text-[#c0c0c0] text-xs font-semibold tracking-wide">
              AI-Powered Payments
            </span>
          </div>

          <h1 className="text-[40px] md:text-[56px] lg:text-[64px] font-bold text-white mb-6 leading-[1.1] tracking-tight">
            Send money as
            <br />
            naturally as{" "}
            <span className="text-[#56E5A4]">speaking.</span>
          </h1>

          <p className="text-base md:text-lg text-[#9a9a9a] mb-10 max-w-xl mx-auto leading-relaxed">
            Voice or text. AI parses your command, confirms the details,
            and sends money instantly across Nigerian banks.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Button
              variant="primary"
              size="lg"
              onClick={() => router.push("/signup")}
            >
              Get Started Free
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              See How It Works
            </Button>
          </div>
        </motion.div>

        {/* Demo preview card */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-16 max-w-md mx-auto"
        >
          <div className="p-[1.2rem] rounded-[26px] bg-gradient-to-br from-[rgba(255,255,255,0.05)] to-[rgba(0,0,0,0.55)] border border-[rgba(192,192,192,0.15)] shadow-[0_25px_40px_rgba(0,0,0,0.56)] backdrop-blur-xl">
            <div className="bg-[rgba(0,0,0,0.75)] rounded-[22px] p-6 border border-[rgba(255,255,255,0.05)]">
              {/* Chat preview */}
              <div className="space-y-3">
                <div className="flex justify-end">
                  <div className="bg-[rgba(255,255,255,0.08)] border border-[rgba(192,192,192,0.2)] rounded-2xl rounded-br-md px-4 py-2.5 max-w-[80%]">
                    <p className="text-white text-sm">&quot;Send ₦5,000 to Tobi at GTBank&quot;</p>
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[85%]">
                    <p className="text-[rgba(255,255,255,0.8)] text-sm">
                      Got it! Sending <span className="text-[#56E5A4] font-semibold">₦5,000</span> to{" "}
                      <span className="text-white font-semibold">Tobi Adeyemi</span> at GTBank.
                    </p>
                    <p className="text-[rgba(255,255,255,0.4)] text-xs mt-1.5">Confirm to proceed?</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="bg-gradient-to-br from-[rgba(192,192,192,0.9)] to-[rgba(86,229,164,0.8)] rounded-2xl rounded-br-md px-4 py-2 max-w-[40%]">
                    <p className="text-black text-sm font-semibold">Confirm ✓</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-14 flex justify-center gap-12 md:gap-16"
        >
          {[
            { value: "₦2.5M+", label: "Transactions" },
            { value: "5K+", label: "Active Users" },
            { value: "99.9%", label: "Uptime" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-xl md:text-2xl font-bold text-[#c0c0c0]">{stat.value}</div>
              <div className="text-xs text-[#9a9a9a] mt-1 font-medium">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

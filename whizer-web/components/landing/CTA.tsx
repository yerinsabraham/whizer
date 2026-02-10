"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

export default function CTA() {
  const router = useRouter();

  return (
    <section className="py-16 px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="relative max-w-3xl mx-auto rounded-[28px] overflow-hidden"
      >
        {/* Glass card with gradient bg */}
        <div className="relative p-12 md:p-16 text-center bg-gradient-to-br from-[rgba(255,255,255,0.08)] to-[rgba(0,0,0,0.7)] border border-[rgba(192,192,192,0.2)] backdrop-blur-xl">
          {/* Floating orbs */}
          <div
            className="absolute -top-[120px] right-[10%] w-[240px] h-[240px] rounded-full opacity-40 pointer-events-none"
            style={{
              background: "rgba(86, 229, 164, 0.4)",
              filter: "blur(18px)",
            }}
          />
          <div
            className="absolute -bottom-[90px] left-[8%] w-[200px] h-[200px] rounded-full opacity-35 pointer-events-none"
            style={{
              background: "rgba(192, 192, 192, 0.35)",
              filter: "blur(18px)",
            }}
          />

          {/* Content */}
          <div className="relative z-10 space-y-5">
            <h2 className="text-2xl md:text-[2.6rem] font-bold text-white leading-tight">
              Be among the first to experience
              <br />
              the future of payments.
            </h2>
            <p className="text-[#9a9a9a] text-base leading-relaxed max-w-md mx-auto">
              Create your free account and start sending money with just your voice.
            </p>
            <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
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
                onClick={() => router.push("/login")}
              >
                Log In
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

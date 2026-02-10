"use client";

import { motion } from "framer-motion";

const steps = [
  {
    number: "1",
    title: "Speak or type",
    description: '"Send ₦5,000 to Tobi at GTBank"',
    accent: "#c0c0c0",
  },
  {
    number: "2",
    title: "Whizer understands",
    description: "AI parses your intent and confirms recipients and amounts",
    accent: "#56E5A4",
  },
  {
    number: "3",
    title: "Money sent",
    description: "Instant transfer via Paystack to any Nigerian bank",
    accent: "#c0c0c0",
  },
];

export default function HowItWorks() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-[#9a9a9a] mb-3 font-semibold">
            How It Works
          </p>
          <h2 className="text-3xl md:text-[38px] font-bold text-white">
            Three steps. That&apos;s it.
          </h2>
        </motion.div>

        <div className="space-y-6">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.12 }}
              className="flex items-start gap-5 bg-[rgba(26,26,26,0.8)] border border-[rgba(192,192,192,0.15)] rounded-2xl p-6 hover:border-[rgba(192,192,192,0.35)] hover:-translate-y-1 shadow-[0_18px_32px_rgba(0,0,0,0.45)] transition-all duration-[400ms] backdrop-blur-sm"
            >
              {/* Step number */}
              <div
                className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                style={{
                  background: `${step.accent}18`,
                  color: step.accent,
                }}
              >
                {step.number}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-white mb-1">
                  {step.title}
                </h3>
                <p className="text-[#9a9a9a] text-sm">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

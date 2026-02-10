"use client";

import { InputHTMLAttributes, forwardRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, type = "text", ...props }, ref) => {
    const [isFocused, setIsFocused] = useState(false);
    const [hasValue, setHasValue] = useState(false);

    const isFloating = isFocused || hasValue || !!props.value;

    return (
      <div className="w-full">
        <div className="relative">
          <input
            ref={ref}
            type={type}
            className={cn(
              "w-full h-[54px] px-5 pt-6 pb-2",
              "bg-[rgba(255,255,255,0.05)] rounded-full",
              "border backdrop-blur-[12px] transition-all duration-300",
              "shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_25px_60px_rgba(0,0,0,0.35)]",
              isFocused
                ? "border-[rgba(192,192,192,0.5)]"
                : "border-[rgba(192,192,192,0.25)]",
              error && !isFocused && "border-[#f5a4b6]",
              "text-white text-[15px] font-normal",
              "outline-none",
              "placeholder:text-[rgba(255,255,255,0.35)]",
              "caret-[#56E5A4]",
              className
            )}
            onFocus={(e) => {
              setIsFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              setHasValue(!!e.target.value);
              props.onBlur?.(e);
            }}
            onChange={(e) => {
              setHasValue(!!e.target.value);
              props.onChange?.(e);
            }}
            {...props}
          />

          <motion.label
            className={cn(
              "absolute left-5 pointer-events-none origin-left",
              error && !isFocused ? "text-[#f5a4b6]" : isFocused ? "text-[#56E5A4]" : "text-[rgba(255,255,255,0.45)]"
            )}
            animate={{
              top: isFloating ? "10px" : "50%",
              y: isFloating ? 0 : "-50%",
              fontSize: isFloating ? "11px" : "15px",
            }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          >
            {label}
          </motion.label>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="text-[#f5a4b6] text-xs mt-1.5 ml-1"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;

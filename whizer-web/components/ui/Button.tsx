"use client";

import { forwardRef } from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "metallic";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "size"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      fullWidth = false,
      loading = false,
      className,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none";

    const variants: Record<ButtonVariant, string> = {
      primary:
        "bg-gradient-to-br from-[rgba(192,192,192,0.9)] to-[rgba(86,229,164,0.8)] text-black font-semibold shadow-[0_10px_35px_rgba(192,192,192,0.25)] hover:shadow-[0_16px_40px_rgba(192,192,192,0.3)]",
      secondary:
        "bg-transparent border border-[rgba(192,192,192,0.7)] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]",
      ghost:
        "text-[rgba(255,255,255,0.8)] hover:text-white hover:bg-[rgba(255,255,255,0.05)] border border-transparent",
      metallic:
        "bg-gradient-to-r from-[#d4d4d4] via-[#a8a8b0] to-[#c0c0c8] text-[#0a0a0a] font-bold hover:from-[#e0e0e0] hover:via-[#b4b4bc] hover:to-[#ccccdd] shadow-[0_4px_20px_rgba(255,255,255,0.12)]",
    };

    const sizes: Record<ButtonSize, string> = {
      sm: "h-9 px-6 text-sm rounded-full gap-2",
      md: "h-11 px-7 text-base rounded-full gap-2",
      lg: "h-[52px] px-8 text-base rounded-full gap-2",
    };

    return (
      <motion.button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && "w-full",
          className
        )}
        disabled={disabled || loading}
        whileHover={disabled ? {} : { scale: 1.015 }}
        whileTap={disabled ? {} : { scale: 0.985 }}
        transition={{ duration: 0.15 }}
        {...props}
      >
        {loading ? (
          <svg
            className="animate-spin h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : null}
        {children as React.ReactNode}
      </motion.button>
    );
  }
);

Button.displayName = "Button";

export default Button;

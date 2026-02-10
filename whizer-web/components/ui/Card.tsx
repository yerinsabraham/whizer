"use client";

import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "glass" | "bordered";
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ variant = "default", className, children, ...props }, ref) => {
    const variants = {
      default: "bg-[rgba(26,26,26,0.8)] border border-[rgba(192,192,192,0.15)] shadow-[0_18px_32px_rgba(0,0,0,0.45)]",
      glass:
        "bg-[rgba(255,255,255,0.05)] backdrop-blur-xl border border-[rgba(192,192,192,0.15)] shadow-[0_25px_40px_rgba(0,0,0,0.56)]",
      bordered: "bg-[rgba(0,0,0,0.75)] border border-[rgba(255,255,255,0.05)]",
    };

    return (
      <div
        ref={ref}
        className={cn("rounded-2xl p-6", variants[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export default Card;

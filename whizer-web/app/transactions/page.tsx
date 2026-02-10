"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import AuthGuard from "@/components/auth/AuthGuard";
import AppShell from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/use-auth";

type TransactionCategory = "transfer" | "bills" | "card" | "insights" | "wallet";

type Transaction = {
  id: string;
  name: string;
  amount: number;
  label: string;
  timestamp: string;
  category: TransactionCategory;
};

const TRANSACTIONS: Transaction[] = [
  {
    id: "tx-001",
    name: "GTBank – Tobi Adeyemi",
    amount: -5000,
    label: "Groceries",
    timestamp: "Today · 10:24 AM",
    category: "transfer",
  },
  {
    id: "tx-002",
    name: "Smile Communications",
    amount: -12500,
    label: "Bills",
    timestamp: "Today · 8:02 AM",
    category: "bills",
  },
  {
    id: "tx-003",
    name: "Whizer Card · Apple",
    amount: -34500,
    label: "Tech & Lifestyle",
    timestamp: "Yesterday · 6:45 PM",
    category: "card",
  },
  {
    id: "tx-004",
    name: "Wallet Funding",
    amount: 80000,
    label: "Account Top-up",
    timestamp: "Yesterday · 4:12 PM",
    category: "wallet",
  },
  {
    id: "tx-005",
    name: "Lekki Toll",
    amount: -2000,
    label: "Transport",
    timestamp: "Tue · 2:05 PM",
    category: "bills",
  },
  {
    id: "tx-006",
    name: "Insights Summary",
    amount: 0,
    label: "Spending advisory",
    timestamp: "Mon · 9:30 AM",
    category: "insights",
  },
];

const CATEGORY_METRICS: Record<
  TransactionCategory,
  { iconType: string; color: string; accent: string }
> = {
  transfer: {
    iconType: "arrow-up",
    color: "rgba(86,229,164,0.14)",
    accent: "#56E5A4",
  },
  bills: {
    iconType: "flash",
    color: "rgba(255,255,255,0.1)",
    accent: "rgba(123,209,255,0.9)",
  },
  card: {
    iconType: "card",
    color: "rgba(255,255,255,0.08)",
    accent: "rgba(255,255,255,0.75)",
  },
  insights: {
    iconType: "sparkles",
    color: "rgba(111,94,255,0.16)",
    accent: "rgba(147,138,255,0.9)",
  },
  wallet: {
    iconType: "wallet",
    color: "rgba(255,255,255,0.12)",
    accent: "#56E5A4",
  },
};

function TransactionsContent() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const filteredTransactions = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return TRANSACTIONS;
    }

    return TRANSACTIONS.filter((tx) => {
      const normalizedAmount = Math.abs(tx.amount).toString();
      return (
        tx.name.toLowerCase().includes(trimmed) ||
        tx.label.toLowerCase().includes(trimmed) ||
        normalizedAmount.includes(trimmed.replace(/\D/g, ""))
      );
    });
  }, [searchQuery]);

  const handleToggleSearch = useCallback(() => {
    setIsSearchActive((prev) => {
      if (prev) {
        setSearchQuery("");
      }
      return !prev;
    });
  }, []);

  const formatAmount = (amount: number) => {
    const formatted = Math.abs(amount).toLocaleString("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    });
    return amount < 0 ? `-${formatted}` : `+${formatted}`;
  };

  const getLabelColor = (label: string, category: TransactionCategory) => {
    const labelLower = label.toLowerCase();
    if (labelLower.includes("grocery") || labelLower.includes("top-up")) {
      return "bg-[rgba(86,229,164,0.15)] text-[#56E5A4]";
    } else if (labelLower.includes("bill") || labelLower.includes("transport")) {
      return "bg-[rgba(123,209,255,0.15)] text-[rgba(123,209,255,0.9)]";
    } else if (labelLower.includes("tech") || labelLower.includes("lifestyle")) {
      return "bg-[rgba(255,255,255,0.08)] text-[rgba(255,255,255,0.7)]";
    } else if (labelLower.includes("advisory") || category === "insights") {
      return "bg-[rgba(147,138,255,0.15)] text-[rgba(147,138,255,0.9)]";
    }
    return "bg-[rgba(255,255,255,0.08)] text-[rgba(255,255,255,0.6)]";
  };

  const renderCategoryIcon = (iconType: string, accent: string) => {
    const iconProps = {
      className: "w-5 h-5",
      style: { color: accent },
      fill: "none",
      viewBox: "0 0 24 24",
      stroke: "currentColor",
      strokeWidth: 1.5,
    };

    switch (iconType) {
      case "arrow-up":
        return (
          <svg {...iconProps}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
          </svg>
        );
      case "flash":
        return (
          <svg {...iconProps}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
          </svg>
        );
      case "card":
        return (
          <svg {...iconProps}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
          </svg>
        );
      case "sparkles":
        return (
          <svg {...iconProps}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
        );
      case "wallet":
        return (
          <svg {...iconProps}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto pb-16 lg:pb-0">
        <div className="max-w-5xl mx-auto px-4 py-6 md:px-6 md:py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                Transactions
              </h1>
              <p className="text-sm text-[rgba(255,255,255,0.5)]">
                {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Search Toggle */}
              <button
                onClick={handleToggleSearch}
                className={`p-2.5 rounded-xl transition-all ${
                  isSearchActive
                    ? "bg-[rgba(86,229,164,0.12)] border border-[rgba(86,229,164,0.25)] text-[#56E5A4]"
                    : "bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.1)] text-[rgba(255,255,255,0.6)] hover:text-white"
                }`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-[rgba(86,229,164,0.32)] to-[rgba(86,229,164,0.08)] border border-[rgba(86,229,164,0.2)] flex items-center justify-center text-[#56E5A4] text-sm font-semibold"
                >
                  {user?.name?.[0]?.toUpperCase() || "U"}
                </button>

                {showProfileMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowProfileMenu(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-56 bg-[rgba(12,12,16,0.95)] backdrop-blur-2xl border border-[rgba(192,192,192,0.15)] rounded-2xl shadow-2xl overflow-hidden z-20">
                      <div className="p-4 border-b border-[rgba(192,192,192,0.1)]">
                        <p className="text-sm font-medium text-white">
                          {user?.name || "User"}
                        </p>
                        <p className="text-xs text-[rgba(255,255,255,0.5)] mt-0.5">
                          {user?.email}
                        </p>
                      </div>
                      <div className="p-2">
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            router.push("/settings");
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm text-[rgba(255,255,255,0.7)] hover:bg-[rgba(255,255,255,0.05)] rounded-xl transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          Settings
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            signOut();
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm text-[#f5a4b6] hover:bg-[rgba(245,164,182,0.05)] rounded-xl transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          Log out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Search Bar */}
          {isSearchActive && (
            <div className="mb-6 animate-in slide-in-from-top-2 duration-200">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search transactions..."
                autoFocus
                className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.15)] rounded-2xl px-5 py-3.5 text-white placeholder:text-[rgba(255,255,255,0.4)] focus:outline-none focus:border-[rgba(86,229,164,0.3)] focus:bg-[rgba(86,229,164,0.03)] transition-all"
              />
            </div>
          )}

          {/* Transactions List */}
          <div className="space-y-0">
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-[rgba(255,255,255,0.5)] text-sm">
                  No transactions found
                </p>
              </div>
            ) : (
              filteredTransactions.map((tx, index) => {
                const metric = CATEGORY_METRICS[tx.category];
                const isLast = index === filteredTransactions.length - 1;
                
                return (
                  <div key={tx.id} className="relative flex gap-4 pb-6">
                    {/* Timeline */}
                    <div className="relative flex flex-col items-center">
                      {/* Icon */}
                      <div
                        className="flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center z-10"
                        style={{
                          backgroundColor: metric.color,
                        }}
                      >
                        {renderCategoryIcon(metric.iconType, metric.accent)}
                      </div>
                      {/* Vertical Line */}
                      {!isLast && (
                        <div className="absolute top-14 bottom-0 w-[2px] bg-[rgba(255,255,255,0.08)]" />
                      )}
                    </div>

                    {/* Transaction Content */}
                    <div className="flex-1 min-w-0 pt-2">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-semibold text-white mb-1">
                            {tx.name}
                          </h3>
                          <p className="text-sm text-[rgba(255,255,255,0.5)]">
                            {tx.timestamp}
                          </p>
                        </div>
                        <p
                          className={`text-base font-bold whitespace-nowrap ${
                            tx.amount > 0
                              ? "text-[#56E5A4]"
                              : tx.amount < 0
                              ? "text-white"
                              : "text-[rgba(255,255,255,0.5)]"
                          }`}
                        >
                          {formatAmount(tx.amount)}
                        </p>
                      </div>
                      {/* Label Tag */}
                      <span className={`inline-block text-xs font-medium px-3 py-1.5 rounded-full ${getLabelColor(tx.label, tx.category)}`}>
                        {tx.label}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function TransactionsPage() {
  return (
    <AuthGuard>
      <TransactionsContent />
    </AuthGuard>
  );
}

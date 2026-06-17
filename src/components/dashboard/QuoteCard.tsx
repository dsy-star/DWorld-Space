"use client";
import { useState, useEffect, useCallback, memo } from "react";
import { motion } from "framer-motion";
import { Quotes, ArrowsClockwise } from "@phosphor-icons/react";
import { getDailyQuote, quotes } from "@/lib/quotes";

function QuoteCardInner() {
  const [quote, setQuote] = useState(getDailyQuote());
  const [isDaily, setIsDaily] = useState(true);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const schedule = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      return setTimeout(() => {
        setQuote(getDailyQuote());
        setIsDaily(true);
        setKey((k) => k + 1);
        schedule();
      }, midnight.getTime() - now.getTime() + 1000);
    };
    const t = schedule();
    return () => clearTimeout(t);
  }, []);

  const refresh = () => { setQuote(quotes[Math.floor(Math.random() * quotes.length)]); setIsDaily(false); setKey((k) => k + 1); };
  const reset = () => { setQuote(getDailyQuote()); setIsDaily(true); setKey((k) => k + 1); };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 20 }}
      className="relative overflow-hidden rounded-[2.5rem] bg-surface border border-border/50 p-7 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] flex flex-col justify-between min-h-[180px] group/card">
      <div className="flex items-start justify-between">
        <Quotes size={28} weight="duotone" className="text-accent/30" />
        <div className="flex items-center gap-1">
          {!isDaily && (
            <motion.button whileTap={{ scale: 0.85 }} onClick={reset} className="p-1 rounded-lg text-muted/50 hover:text-muted transition-colors" title="回到今日格言">
              <ArrowsClockwise size={14} weight="bold" />
            </motion.button>
          )}
          <motion.button whileTap={{ scale: 0.85 }} onClick={refresh} className="p-1 rounded-lg text-muted/50 hover:text-accent transition-colors" title="换一条">
            <ArrowsClockwise size={14} weight="bold" />
          </motion.button>
        </div>
      </div>

      <motion.p key={key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="text-[15px] leading-relaxed text-foreground font-medium tracking-tight">{quote.text}</motion.p>
      <motion.p key={`a-${key}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.3 }}
        className="text-[11px] text-muted mt-3 font-medium tracking-wide uppercase">
        — {quote.author}
        {!isDaily && <span className="ml-2 text-[9px] text-muted/40 font-normal normal-case">随机</span>}
      </motion.p>
      <motion.div initial={{ width: 0 }} animate={{ width: "40%" }} transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }}
        className="h-[2px] bg-accent/20 rounded-full mt-4" />
    </motion.div>
  );
}

export const QuoteCard = memo(QuoteCardInner);
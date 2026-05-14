"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Compass, Home, Layers, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "首页", icon: Home },
  { href: "/itineraries", label: "我的行程", icon: Layers },
  { href: "/connect", label: "串联", icon: Compass },
  { href: "/settings", label: "设置", icon: Settings },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-phone justify-between border-t border-border bg-background/95 px-2 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map((it) => {
        const active =
          it.href === "/" ? path === "/" : path.startsWith(it.href);
        const Icon = it.icon;
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="bottom-nav-active"
                className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <motion.span
              whileTap={{ scale: 0.82, rotate: -8 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
              className="flex items-center justify-center"
            >
              <Icon className="size-5" strokeWidth={active ? 2.4 : 1.8} />
            </motion.span>
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

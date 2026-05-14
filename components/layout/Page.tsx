"use client";

import { cn } from "@/lib/utils";

export function Page({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <main className={cn("flex flex-1 flex-col safe-bottom", className)}>
      {children}
    </main>
  );
}

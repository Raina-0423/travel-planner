"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  title?: string;
  subtitle?: string;
  back?: boolean | string;
  right?: React.ReactNode;
  className?: string;
};

export function PageHeader({ title, subtitle, back, right, className }: Props) {
  const router = useRouter();
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex items-center gap-2 bg-background/95 px-3 py-3 backdrop-blur",
        className,
      )}
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 8px)" }}
    >
      {back ? (
        typeof back === "string" ? (
          <Link
            href={back}
            className="flex size-9 items-center justify-center rounded-full hover:bg-accent"
          >
            <ChevronLeft className="size-5" />
          </Link>
        ) : (
          <button
            onClick={() => router.back()}
            className="flex size-9 items-center justify-center rounded-full hover:bg-accent"
          >
            <ChevronLeft className="size-5" />
          </button>
        )
      ) : (
        <Link
          href="/"
          className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm"
          aria-label="返回首页"
        >
          <Image
            src="/icon.svg"
            alt=""
            width={36}
            height={36}
            className="size-full object-cover"
          />
        </Link>
      )}
      <div className="flex-1 min-w-0">
        {title && <h1 className="truncate text-base font-semibold">{title}</h1>}
        {subtitle && (
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {right ?? <div className="size-9" />}
    </header>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SearchBox from "@/components/SearchBox";
import UserMenu from "@/components/auth/UserMenu";

export default function TopBar() {
  const router = useRouter();

  return (
    <header className="relative z-40 hidden h-16 shrink-0 items-center justify-between gap-6 border-b border-white/8 bg-[#0B0F0E] px-8 md:flex">
      {/* Back / Forward */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/8 bg-surface text-[#A3B1AC] transition-colors duration-150 hover:border-white/20 hover:bg-[#1B2421] hover:text-white active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          onClick={() => router.forward()}
          aria-label="Go forward"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/8 bg-surface text-[#A3B1AC] transition-colors duration-150 hover:border-white/20 hover:bg-[#1B2421] hover:text-white active:scale-95"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Search */}
      <div className="mx-auto max-w-xl flex-1">
        <SearchBox />
      </div>

      {/* User menu */}
      <div className="flex shrink-0 items-center">
        <UserMenu />
      </div>
    </header>
  );
}

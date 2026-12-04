"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function UserMenu({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside tap or Escape
  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSignOut = async () => {
    setError("");
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message);
      setIsOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  };

  // Placeholder while the session loads, so "Sign in" doesn't flash
  if (isPending) {
    return (
      <div
        aria-hidden="true"
        className="h-8 w-8 animate-pulse rounded-full bg-white/8"
      />
    );
  }

  if (!session) {
    return (
      <Link
        href="/sign-in"
        className="brand-gradient rounded-full px-4 py-2 text-xs font-bold text-[#0B0F0E] active:scale-95"
      >
        Sign in
      </Link>
    );
  }

  const { name, email } = session.user;

  const avatar = (
    <div className="brand-gradient flex h-8 w-8 items-center justify-center rounded-full p-0.5">
      <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0B0F0E] text-[10px] font-bold text-[#4CD964]">
        {getInitials(name)}
      </div>
    </div>
  );

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label="User account menu"
        className={
          compact
            ? "flex h-11 w-11 items-center justify-center rounded-full"
            : "flex items-center gap-2 rounded-full border border-white/8 bg-surface p-1 pr-2.5 transition-colors duration-150 hover:border-white/20 hover:bg-[#1B2421]"
        }
      >
        {avatar}
        {!compact && (
          <>
            <span className="max-w-32 truncate text-xs font-semibold text-white">
              {name}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#A3B1AC] transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </>
        )}
      </button>

      {isOpen && (
        <div className="animate-fadeIn absolute right-0 top-12 z-50 w-64 rounded-2xl border border-white/12 bg-surface py-2 shadow-[0_16px_40px_rgba(0,0,0,0.8)]">
          <div className="border-b border-white/6 px-4 py-2.5">
            <p className="truncate text-xs font-bold text-white">{name}</p>
            <p className="mt-0.5 truncate text-[11px] text-[#A3B1AC]">
              {email}
            </p>
          </div>

          <div className="py-1">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex min-h-11 w-full items-center gap-2.5 px-4 py-2 text-left text-xs text-error transition-colors hover:bg-error/10 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              <span>{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
            {error && (
              <p role="alert" className="px-4 pb-1 text-[11px] text-error">
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

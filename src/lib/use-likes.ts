"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { forgetTrack, getSavedTrack, saveTracks } from "@/lib/liked-store";
import { lookupTrack } from "@/lib/track-registry";
import type { Track } from "@/types/music";

const GUEST_KEY = "vibra:liked";
const GUEST = "guest";
const IMPORT_SIZE = 500;
const NO_IDS: string[] = [];

function readGuestIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(GUEST_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function writeGuestIds(ids: string[]) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

async function request(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: "no-store", ...init });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

function postLikes(items: { id: string; track: Track | null }[]) {
  return request("/api/likes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
}

// Moves browser likes into the account, then loads the account's likes
async function loadAccountLikes(): Promise<string[]> {
  const guestIds = readGuestIds();
  if (guestIds.length > 0) {
    for (let i = 0; i < guestIds.length; i += IMPORT_SIZE) {
      await postLikes(
        guestIds
          .slice(i, i + IMPORT_SIZE)
          .map((id) => ({ id, track: getSavedTrack(id) ?? null })),
      );
    }
    writeGuestIds([]); // only after every upload succeeded
  }

  const res = await request("/api/likes");
  const data = (await res.json()) as { ids: string[]; tracks: Track[] };
  saveTracks(data.tracks);
  return data.ids;
}

export function useLikes() {
  const { data: session, isPending } = authClient.useSession();
  const owner = isPending ? null : (session?.user.id ?? GUEST);

  const [state, setState] = useState<{ owner: string | null; ids: string[] }>({
    owner: null,
    ids: NO_IDS,
  });
  // Sends changes one at a time, so quick like/unlike clicks stay in order
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;

    async function load(currentOwner: string) {
      let ids: string[] = NO_IDS;
      if (currentOwner === GUEST) {
        ids = readGuestIds();
      } else {
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            ids = await loadAccountLikes();
            break;
          } catch (err) {
            console.error("[likes] load failed:", err);
            await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
          }
          if (cancelled) return;
        }
      }
      if (!cancelled) setState({ owner: currentOwner, ids });
    }

    load(owner);
    return () => {
      cancelled = true;
    };
  }, [owner]);

  // Never show one user's likes to another while switching accounts
  const likesReady = owner !== null && state.owner === owner;
  const likedIds = likesReady ? state.ids : NO_IDS;

  const toggleLike = useCallback(
    (id: string) => {
      if (!likesReady || !owner) return;
      const liking = !likedIds.includes(id);
      const updated = liking
        ? [...likedIds, id]
        : likedIds.filter((x) => x !== id);

      // Keep a copy of the song so Liked Songs never needs the API for it
      const track = lookupTrack(id) ?? getSavedTrack(id) ?? null;
      if (liking && track) saveTracks([track]);

      setState({ owner, ids: updated }); // update the screen immediately

      if (owner === GUEST) {
        if (!liking) forgetTrack(id);
        writeGuestIds(updated);
        return;
      }

      queue.current = queue.current.then(async () => {
        try {
          if (liking) await postLikes([{ id, track }]);
          else {
            await request(`/api/likes?id=${encodeURIComponent(id)}`, {
              method: "DELETE",
            });
          }
        } catch (err) {
          console.error("[likes] save failed:", err);
          // Undo the change on screen
          setState((prev) => {
            if (prev.owner !== owner) return prev;
            const without = prev.ids.filter((x) => x !== id);
            return { owner, ids: liking ? without : [...without, id] };
          });
        }
      });
    },
    [likesReady, likedIds, owner],
  );

  return { likedIds, likesReady, toggleLike };
}

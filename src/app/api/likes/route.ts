import { connection, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import {
  addLikes,
  getLikes,
  removeLike,
  type LikeInput,
} from "@/server/db/likes";
import type { Track } from "@/types/music";

const MAX_ITEMS = 500;
const ID_PATTERN = /^[\w-]{1,64}$/;
const TEXT_FIELDS = [
  "id",
  "name",
  "artist_id",
  "artist_name",
  "album_id",
  "album_name",
  "image",
  "audio",
  "license_ccurl",
  "shareurl",
] as const;

// Never store whatever the browser sends: keep only known fields
function cleanTrack(value: unknown, id: string): Track | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Record<string, unknown>;
  const track: Record<string, string | number> = {};
  for (const field of TEXT_FIELDS) {
    const text = source[field];
    if (typeof text !== "string" || text.length > 2000) return null;
    track[field] = text;
  }
  const duration = Number(source.duration);
  if (track.id !== id || !Number.isFinite(duration)) return null;
  track.duration = duration;
  return track as unknown as Track;
}

async function getUserId(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const unauthorized = () =>
  NextResponse.json({ error: "Not signed in" }, { status: 401 });

function failed(err: unknown) {
  console.error("[api/likes]", err);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}

export async function GET(request: Request) {
  await connection();
  try {
    const userId = await getUserId(request);
    if (!userId) return unauthorized();
    return NextResponse.json(await getLikes(userId));
  } catch (err) {
    return failed(err);
  }
}

export async function POST(request: Request) {
  await connection();
  try {
    const userId = await getUserId(request);
    if (!userId) return unauthorized();

    const body = await request.json().catch(() => null);
    const raw: unknown = body?.items;
    if (!Array.isArray(raw) || raw.length > MAX_ITEMS) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const items: LikeInput[] = raw.flatMap((item) => {
      const id: unknown = item?.id;
      if (typeof id !== "string" || !ID_PATTERN.test(id)) return [];
      return [{ id, track: cleanTrack(item.track, id) }];
    });

    await addLikes(userId, items);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return failed(err);
  }
}

export async function DELETE(request: Request) {
  await connection();
  try {
    const userId = await getUserId(request);
    if (!userId) return unauthorized();

    const id = new URL(request.url).searchParams.get("id");
    if (!id || !ID_PATTERN.test(id)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    await removeLike(userId, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return failed(err);
  }
}

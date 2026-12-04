import { getDb } from "@/server/db/mongodb";
import type { Track } from "@/types/music";

type LikeDoc = {
  userId: string;
  trackId: string;
  track: Track | null; // saved copy, so lists load without the music API
  likedAt: Date;
};

export type LikeInput = { id: string; track: Track | null };

let indexReady: Promise<unknown> | null = null;

async function likes() {
  const collection = getDb().collection<LikeDoc>("likes");
  // One like per user per song; created once per server instance
  indexReady ??= collection
    .createIndex({ userId: 1, trackId: 1 }, { unique: true })
    .catch((err) => {
      indexReady = null;
      throw err;
    });
  await indexReady;
  return collection;
}

export async function getLikes(userId: string) {
  const collection = await likes();
  const docs = await collection.find({ userId }).sort({ likedAt: 1 }).toArray();
  return {
    ids: docs.map((doc) => doc.trackId),
    tracks: docs.flatMap((doc) => (doc.track ? [doc.track] : [])),
  };
}

export async function addLikes(userId: string, items: LikeInput[]) {
  if (items.length === 0) return;
  const collection = await likes();
  const now = Date.now();
  await collection.bulkWrite(
    items.map(({ id, track }, index) => {
      const likedAt = new Date(now + index); // keeps the original order
      return {
        updateOne: {
          filter: { userId, trackId: id },
          update: track
            ? { $set: { track }, $setOnInsert: { likedAt } }
            : { $setOnInsert: { likedAt, track: null } },
          upsert: true,
        },
      };
    }),
  );
}

export async function removeLike(userId: string, trackId: string) {
  const collection = await likes();
  await collection.deleteOne({ userId, trackId });
}

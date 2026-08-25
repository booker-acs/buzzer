import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

// Always fetch fresh — this route is polled every ~600ms by both
// student and teacher screens, so it must never be cached.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [studentsMap, locked, winner, scoresMap] = await Promise.all([
      redis.hgetall(KEYS.students),
      redis.get(KEYS.locked),
      redis.get(KEYS.winner),
      redis.hgetall(KEYS.scores),
    ]);

    const students = studentsMap
      ? Object.entries(studentsMap)
          .map(([id, data]) => ({
            id,
            ...data,
            score: Number(scoresMap?.[id] ?? 0),
          }))
          .sort((a, b) => a.joinedAt - b.joinedAt)
      : [];

    return NextResponse.json({
      students,
      locked: locked !== false, // unset (null) defaults to locked, i.e. safe
      winner: winner || null,
    });
  } catch (err) {
    console.error("state failed:", err);
    return NextResponse.json(
      { error: "Could not reach the session database. Check the server's Redis setup." },
      { status: 500 }
    );
  }
}

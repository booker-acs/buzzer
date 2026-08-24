import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

// Always fetch fresh — this route is polled every ~600ms by both
// student and teacher screens, so it must never be cached.
export const dynamic = "force-dynamic";

export async function GET() {
  const [studentsMap, locked, winner] = await Promise.all([
    redis.hgetall(KEYS.students),
    redis.get(KEYS.locked),
    redis.get(KEYS.winner),
  ]);

  const students = studentsMap
    ? Object.entries(studentsMap)
        .map(([id, data]) => ({ id, ...data }))
        .sort((a, b) => a.joinedAt - b.joinedAt)
    : [];

  return NextResponse.json({
    students,
    locked: locked !== false, // unset (null) defaults to locked, i.e. safe
    winner: winner || null,
  });
}

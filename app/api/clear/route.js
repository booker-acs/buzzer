import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

export async function POST() {
  try {
    await redis.del(KEYS.students);
    await redis.del(KEYS.winner);
    await redis.del(KEYS.scores);
    await redis.set(KEYS.locked, true);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("clear failed:", err);
    return NextResponse.json(
      { error: "Could not reach the session database. Check the server's Redis setup." },
      { status: 500 }
    );
  }
}

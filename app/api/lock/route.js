import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const locked = !!body.locked;

  try {
    if (locked) {
      await redis.set(KEYS.locked, true);
    } else {
      // Starting a new round: clear the previous winner and open the buzzers.
      await redis.del(KEYS.winner);
      await redis.set(KEYS.locked, false);
    }
    return NextResponse.json({ locked });
  } catch (err) {
    console.error("lock failed:", err);
    return NextResponse.json(
      { error: "Could not reach the session database. Check the server's Redis setup." },
      { status: 500 }
    );
  }
}

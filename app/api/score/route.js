import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { id, delta, resolveWinner } = body;

  if (!id || typeof delta !== "number" || !Number.isFinite(delta)) {
    return NextResponse.json({ error: "Missing id or delta." }, { status: 400 });
  }

  try {
    // HINCRBY is atomic, so rapid clicks (or two teachers grading at once)
    // can't stomp on each other the way a read-modify-write would.
    const score = await redis.hincrby(KEYS.scores, id, Math.round(delta));

    // Grading a buzz-in (correct or wrong) resolves the round so the
    // dashboard goes back to "waiting" until the teacher unlocks again.
    if (resolveWinner) {
      const winner = await redis.get(KEYS.winner);
      if (winner?.id === id) {
        await redis.del(KEYS.winner);
      }
    }

    return NextResponse.json({ id, score });
  } catch (err) {
    console.error("score failed:", err);
    return NextResponse.json(
      { error: "Could not reach the session database. Check the server's Redis setup." },
      { status: 500 }
    );
  }
}

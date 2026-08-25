import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { id } = body;

  if (!id) {
    return NextResponse.json({ error: "Missing student id." }, { status: 400 });
  }

  try {
    const locked = await redis.get(KEYS.locked);
    if (locked !== false) {
      return NextResponse.json({ error: "Buzzers are locked." }, { status: 423 });
    }

    const student = await redis.hget(KEYS.students, id);
    const name = student?.name || "Someone";

    // SET ... NX only succeeds if no one has claimed the winner key yet.
    // This is the one atomic step that decides who buzzed in first, even
    // if two students' requests land within milliseconds of each other.
    const claimed = await redis.set(
      KEYS.winner,
      { id, name, buzzedAt: Date.now() },
      { nx: true }
    );

    if (!claimed) {
      const winner = await redis.get(KEYS.winner);
      return NextResponse.json({ error: "Too late!", winner }, { status: 409 });
    }

    // Auto-lock as soon as someone wins, so this round only has one winner
    // until the teacher unlocks for the next question.
    await redis.set(KEYS.locked, true);

    const winner = await redis.get(KEYS.winner);
    return NextResponse.json({ winner });
  } catch (err) {
    console.error("buzz failed:", err);
    return NextResponse.json(
      { error: "Could not reach the session database. Check the server's Redis setup." },
      { status: 500 }
    );
  }
}

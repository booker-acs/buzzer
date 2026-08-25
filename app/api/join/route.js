import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const name = (body.name || "").trim().slice(0, 30);

  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  // A student re-joining (e.g. after a page refresh) reuses their existing
  // id if they have one, so they don't show up twice in the roster.
  const id = body.id && typeof body.id === "string" ? body.id : crypto.randomUUID();

  try {
    await redis.hset(KEYS.students, {
      [id]: { name, joinedAt: Date.now() },
    });
    return NextResponse.json({ id, name });
  } catch (err) {
    console.error("join failed:", err);
    return NextResponse.json(
      { error: "Could not reach the session database. Check the server's Redis setup." },
      { status: 500 }
    );
  }
}

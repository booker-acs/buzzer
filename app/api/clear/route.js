import { NextResponse } from "next/server";
import { redis, KEYS } from "../../../lib/redis";

export async function POST() {
  await redis.del(KEYS.students);
  await redis.del(KEYS.winner);
  await redis.set(KEYS.locked, true);
  return NextResponse.json({ ok: true });
}

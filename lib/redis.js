import { Redis } from "@upstash/redis";

// Vercel's Upstash Redis marketplace integration injects KV_REST_API_URL and
// KV_REST_API_TOKEN automatically once you connect a database to this project.
// Redis.fromEnv() picks those up with no extra config.
export const redis = Redis.fromEnv();

// Redis keys used by this app — all in one place so they're easy to find.
export const KEYS = {
  students: "buzzer:students", // hash: id -> { name, joinedAt }
  locked: "buzzer:locked", // boolean, defaults to true (locked) when unset
  winner: "buzzer:winner", // object: { id, name, buzzedAt } or absent
  scores: "buzzer:scores", // hash: id -> integer score, defaults to 0 when unset
};

import { createHash, timingSafeEqual } from "node:crypto";

export function hashIngestToken(token) {
  return createHash("sha256").update(String(token), "utf8").digest("hex");
}

export function tokenMatches(providedToken, storedHash) {
  if (typeof providedToken !== "string" || !providedToken || typeof storedHash !== "string") return false;
  if (!/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const actual = Buffer.from(hashIngestToken(providedToken), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

import { parseGitHubTokens } from "./github";
import type { Env } from "./types";
import { USER_AGENT } from "./version";

/**
 * GitHub's published IP ranges (api.github.com/meta), used to check whether a request
 * claiming to be GitHub Camo really comes from GitHub. GitHub does not publish a dedicated
 * Camo list and says the meta list is not exhaustive, so this is first run in "observe"
 * mode (log only) before it is enforced.
 */

/** Meta keys whose ranges cover GitHub's own web/API infrastructure. */
const META_KEYS = ["hooks", "web", "api"] as const;
const KV_KEY = "github-meta-ranges:v1";
const REFRESH_SECONDS = 86_400;
const META_URL = "https://api.github.com/meta";

export type CamoVerifyMode = "off" | "observe" | "enforce";

export function getCamoVerifyMode(env: Env): CamoVerifyMode {
  const v = (env.CAMO_IP_VERIFY ?? "observe").trim().toLowerCase();
  return v === "off" || v === "enforce" ? v : "observe";
}

interface ParsedCidr {
  v6: boolean;
  base: bigint;
  mask: bigint;
}

function parseIPv4(ip: string): bigint | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let out = 0n;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n > 255) return null;
    out = (out << 8n) | BigInt(n);
  }
  return out;
}

function parseIPv6(ip: string): bigint | null {
  let addr = ip.toLowerCase();
  // IPv4-mapped / embedded tail (e.g. ::ffff:1.2.3.4)
  const v4Tail = addr.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4Tail) {
    const v4 = parseIPv4(v4Tail[2]);
    if (v4 === null) return null;
    addr = `${v4Tail[1]}${(v4 >> 16n).toString(16)}:${(v4 & 0xffffn).toString(16)}`;
  }
  const halves = addr.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...tail];
  let out = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    out = (out << 16n) | BigInt(Number.parseInt(g, 16));
  }
  return out;
}

export function parseIp(ip: string): { v6: boolean; value: bigint } | null {
  const trimmed = ip.trim();
  if (trimmed.includes(":")) {
    const value = parseIPv6(trimmed);
    return value === null ? null : { v6: true, value };
  }
  const value = parseIPv4(trimmed);
  return value === null ? null : { v6: false, value };
}

export function parseCidr(cidr: string): ParsedCidr | null {
  const [addr, prefixRaw] = cidr.trim().split("/");
  const ip = parseIp(addr ?? "");
  if (!ip) return null;
  const bits = ip.v6 ? 128 : 32;
  const prefix = prefixRaw === undefined ? bits : Number(prefixRaw);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > bits) return null;
  const all = (1n << BigInt(bits)) - 1n;
  const mask = prefix === 0 ? 0n : (all << BigInt(bits - prefix)) & all;
  return { v6: ip.v6, base: ip.value & mask, mask };
}

export function ipInRanges(ip: string, ranges: readonly ParsedCidr[]): boolean {
  const parsed = parseIp(ip);
  if (!parsed) return false;
  return ranges.some((r) => r.v6 === parsed.v6 && (parsed.value & r.mask) === r.base);
}

let memoryRanges: { cidrs: ParsedCidr[]; expires: number } | null = null;
let inflight: Promise<ParsedCidr[] | null> | null = null;

export function clearGitHubIpCache(): void {
  memoryRanges = null;
  inflight = null;
}

function toParsed(cidrs: readonly string[]): ParsedCidr[] {
  return cidrs.map(parseCidr).filter((c): c is ParsedCidr => c !== null);
}

async function fetchMetaCidrs(env: Env, fetchImpl: typeof fetch): Promise<string[] | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": USER_AGENT,
  };
  const token = parseGitHubTokens(env)[0];
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetchImpl(META_URL, { headers });
    if (!res.ok) return null;
    const body = (await res.json()) as Record<string, unknown>;
    const out = new Set<string>();
    for (const key of META_KEYS) {
      const list = body[key];
      if (Array.isArray(list)) {
        for (const c of list) if (typeof c === "string") out.add(c);
      }
    }
    return out.size > 0 ? [...out] : null;
  } catch {
    return null;
  }
}

/** Loads GitHub's ranges: isolate memory → KV → api.github.com/meta. Null if unavailable. */
export async function getGitHubRanges(
  env: Env,
  fetchImpl: typeof fetch = fetch,
): Promise<ParsedCidr[] | null> {
  if (memoryRanges && memoryRanges.expires > Date.now()) return memoryRanges.cidrs;
  if (inflight) return inflight;

  inflight = (async () => {
    let cidrs: string[] | null = null;
    if (env.CACHE) {
      try {
        cidrs = await env.CACHE.get<string[]>(KV_KEY, "json");
      } catch {
        cidrs = null;
      }
    }
    if (!cidrs) {
      cidrs = await fetchMetaCidrs(env, fetchImpl);
      if (cidrs && env.CACHE) {
        try {
          await env.CACHE.put(KV_KEY, JSON.stringify(cidrs), { expirationTtl: REFRESH_SECONDS });
        } catch {
          // ignore KV write errors
        }
      }
    }
    if (!cidrs) return null;
    const parsed = toParsed(cidrs);
    memoryRanges = { cidrs: parsed, expires: Date.now() + REFRESH_SECONDS * 1000 };
    return parsed;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** true / false, or null when the ranges couldn't be loaded. */
export async function isGitHubIp(
  ip: string,
  env: Env,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean | null> {
  const ranges = await getGitHubRanges(env, fetchImpl);
  if (!ranges) return null;
  return ipInRanges(ip, ranges);
}

// Log each source IP once per isolate to keep observation logs readable.
const loggedIps = new Set<string>();
const MAX_LOGGED_IPS = 1000;

export function logCamoIpCheck(ip: string, verified: boolean | null, mode: CamoVerifyMode): void {
  if (loggedIps.has(ip)) return;
  if (loggedIps.size >= MAX_LOGGED_IPS) loggedIps.clear();
  loggedIps.add(ip);
  console.log(JSON.stringify({ event: "camo_ip_check", ip, verified, mode }));
}

export function clearCamoLogDedupe(): void {
  loggedIps.clear();
}

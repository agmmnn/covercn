/** Single source of truth for the Worker version (keep in sync with package.json). */
export const VERSION = "2.0.0";

/** User-Agent sent on every outbound request (GitHub API, image downloads). */
export const USER_AGENT = `covercn-worker/${VERSION}`;

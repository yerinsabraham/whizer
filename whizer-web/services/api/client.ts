import { auth } from "@/lib/firebase";

/**
 * Shared API client for Firebase Cloud Functions.
 * Uses same-origin /api/ path via Firebase Hosting rewrites — no CORS issues.
 */
export async function apiCall<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");

  const token = await user.getIdToken();

  const url = `/api${path}`;
  const res = await fetch(url, {
    method: options.method || (options.body ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    // Try to get error details from response
    let errorMessage = `Request failed (${res.status})`;
    try {
      const contentType = res.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        const err = await res.json();
        errorMessage = err.error || err.message || errorMessage;
      } else {
        const text = await res.text();
        console.error(`API Error ${res.status} at ${url}:`, text.slice(0, 200));
        errorMessage = `${errorMessage}: ${text.slice(0, 100)}`;
      }
    } catch (e) {
      console.error(`Failed to parse error response from ${url}:`, e);
    }
    throw new Error(errorMessage);
  }

  return res.json();
}

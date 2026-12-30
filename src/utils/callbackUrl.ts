const FALLBACK = "/account";

/**
 * Where to go after signing in. `raw` comes straight from the query string, so
 * it is resolved the way a browser would and must stay on `origin`. Checking
 * the first characters is not enough: "/\example.com" and "/<tab>/example.com"
 * both start with a single slash and still resolve to another site.
 */
export function safeCallbackPath(raw: string | null, origin: string): string {
    if (!raw || !raw.startsWith("/")) return FALLBACK;

    try {
        const url = new URL(raw, origin);
        // "/.//example.com" keeps our origin but leaves the path "//example.com",
        // which would be read as another host when it is resolved again.
        if (url.origin !== origin || url.pathname.startsWith("//")) return FALLBACK;
        return url.pathname + url.search + url.hash;
    } catch {
        return FALLBACK;
    }
}

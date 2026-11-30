/**
 * Pure HTTP route classification for THE EXIT DOESN'T EXIST.
 *
 * Ensures:
 * - "/" and "/index.html" serve HTTP 200 OK with the app shell.
 * - Missing static asset extensions (e.g. ".js", ".css", ".png") return HTTP 404 plain text.
 * - All other single-segment and nested missing routes (e.g. "/missing", "/a/b/c")
 *   return HTTP 404 Not Found with the custom interactive horror experience HTML.
 */

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|mp3|wav|ogg|webm|mp4|json|xml|txt|wasm)$/i;

export type RouteDecision =
  | { status: 200; kind: 'document' }
  | { status: 404; kind: 'document' }
  | { status: 404; kind: 'missing-asset' };

export function classifyDocumentRoute(pathname: string): RouteDecision {
  const cleanPath = (pathname.split('?')[0] || '/').trim() || '/';

  if (cleanPath === '/' || cleanPath === '/index.html') {
    return { status: 200, kind: 'document' };
  }

  if (STATIC_ASSET_EXT_RE.test(cleanPath)) {
    return { status: 404, kind: 'missing-asset' };
  }

  return { status: 404, kind: 'document' };
}

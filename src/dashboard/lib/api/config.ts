import { client } from "./generated/client.gen";

let configured = false;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

/**
 * One-time client setup. Cookies are sent with every request (the session cookie is HttpOnly,
 * so the page never sees the token). Data-changing requests repeat the csrf_token cookie in
 * the X-CSRF-Token header (double submit, see contract/openapi.yaml).
 */
export function configureApi(): void {
  if (configured) return;
  configured = true;
  client.setConfig({
    baseUrl: process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000",
    credentials: "include",
  });
  client.interceptors.request.use((request) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      const token = readCookie("csrf_token");
      if (token) request.headers.set("X-CSRF-Token", token);
    }
    return request;
  });
}

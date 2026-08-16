import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit } from "@/Shared/rate-limit";

const allowedOrigin = process.env.CORS_ALLOWED_ORIGIN ?? "";

const API_LIMIT_RULES: Array<{ pattern: RegExp; limit: number; windowMs: number }> = [
  { pattern: /^\/api\/v1\/auth\/(login|register|refresh)/, limit: 20, windowMs: 10 * 60 * 1000 },
  { pattern: /^\/api\/v1\/commerce\/payments\/callback/, limit: 120, windowMs: 60 * 1000 },
  { pattern: /^\/api\/v1\/ai\//, limit: 240, windowMs: 60 * 1000 },
];

function createCsp(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
}

function applySecurityHeaders(response: NextResponse, csp: string) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  response.headers.set("Content-Security-Policy", csp);

  if (allowedOrigin) {
    response.headers.set("Access-Control-Allow-Origin", allowedOrigin);
    response.headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Callback-Signature");
    response.headers.set("Vary", "Origin");
  }
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // A fresh nonce allows Next.js App Router's inline hydration scripts to execute
  // without weakening the CSP with `unsafe-inline` for JavaScript.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = createCsp(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  if (pathname.startsWith("/api/") && req.method === "OPTIONS") {
    const preflight = new NextResponse(null, { status: 204 });
    applySecurityHeaders(preflight, csp);
    return preflight;
  }

  if (pathname.startsWith("/api/")) {
    const ip =
      req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const matchedRule = API_LIMIT_RULES.find((rule) => rule.pattern.test(pathname));

    if (matchedRule) {
      const key = `${ip}:${pathname}:${matchedRule.windowMs}`;
      const rate = checkRateLimit({ key, limit: matchedRule.limit, windowMs: matchedRule.windowMs });

      if (!rate.allowed) {
        const response = NextResponse.json(
          {
            success: false,
            error: {
              code: "RATE_LIMITED",
              message: "تعداد درخواست بیش از حد مجاز است. لطفاً بعداً تلاش کنید.",
            },
          },
          { status: 429 }
        );
        applySecurityHeaders(response, csp);
        response.headers.set("Retry-After", String(Math.ceil((rate.resetAt - Date.now()) / 1000)));
        return response;
      }
    }
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  applySecurityHeaders(response, csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

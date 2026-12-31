/**
 * The app's API as Strapi routes. Each file in routes/ adds its paths to a
 * Routes list, and index.ts registers them all with strapi.server.
 */
import { readFile } from "node:fs/promises";
import type { UserPublic } from "./auth/session.js";

/** What the handlers use of Koa's context, as Strapi passes it. */
export interface Ctx {
  method: string;
  path: string;
  ip: string;
  /** The path as asked, with its query string. */
  url: string;
  params: unknown;
  query: unknown;
  request: { body: unknown; files?: Record<string, UploadedTemp | UploadedTemp[]> };
  state: {
    /** The app's account, when this browser is signed in (Strapi's own user is `state.user`). */
    account: UserPublic | null;
    [key: string]: unknown;
  };
  cookies: {
    get(name: string, opts?: { signed: boolean }): string | undefined;
    set(name: string, value: string | null, opts?: object): void;
    secure?: boolean;
  };
  status: number;
  body: unknown;
  get(header: string): string;
  set(header: string, value: string): void;
}
interface UploadedTemp { filepath: string; originalFilename: string | null; mimetype: string | null; size: number }

export type Next = () => Promise<unknown>;
export type Middleware = (ctx: Ctx, next: Next) => Promise<unknown>;
export type Handler = (ctx: Ctx) => Promise<unknown> | unknown;

export interface RouteOptions {
  /** Checks to pass first: requireUser, requireAdmin. */
  guard?: Middleware | Middleware[];
  /** Its own rate limit, on top of the general one. */
  limit?: { max: number; window: string };
  /** Keep the answer in Redis until the data changes (lib/cache.ts). */
  cache?: boolean;
}
export interface Route extends RouteOptions { method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; path: string; handler: Handler }

export class Routes {
  readonly list: Route[] = [];
  private readonly guards: Middleware[] = [];

  /** A check for every route added after it. */
  use(guard: Middleware): void { this.guards.push(guard); }

  private add(method: Route["method"], path: string, a: RouteOptions | Handler, b?: Handler): void {
    const opts = typeof a === "function" ? {} : a;
    const handler = typeof a === "function" ? a : b!;
    const own = opts.guard ? [opts.guard].flat() : [];
    this.list.push({ ...opts, method, path, handler, guard: [...this.guards, ...own] });
  }
  get(path: string, a: RouteOptions | Handler, b?: Handler): void { this.add("GET", path, a, b); }
  post(path: string, a: RouteOptions | Handler, b?: Handler): void { this.add("POST", path, a, b); }
  put(path: string, a: RouteOptions | Handler, b?: Handler): void { this.add("PUT", path, a, b); }
  patch(path: string, a: RouteOptions | Handler, b?: Handler): void { this.add("PATCH", path, a, b); }
  delete(path: string, a: RouteOptions | Handler, b?: Handler): void { this.add("DELETE", path, a, b); }
}

/** Strapi's router takes the first match, so fixed paths go before `:param` ones ("/concerts/followup" before "/concerts/:id"). */
export function mostSpecificFirst(a: Route, b: Route): number {
  const key = (r: Route) => r.path.split("/").map((part) => (part.includes(":") ? 1 : 0)).join("");
  return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
}

export function send(ctx: Ctx, status: number, body?: unknown): void {
  ctx.body = body ?? null; // Koa makes an empty body a 204, so set the status after it
  ctx.status = status;
}

/** An error whose message the browser may see. */
export class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

type LogFn = { (msg: string): void; (data: object, msg: string): void };
const logger = (level: "info" | "warn" | "error"): LogFn => (a: string | object, b?: string) => {
  const out = (globalThis as { strapi?: { log: Record<string, (m: string) => void> } }).strapi?.log ?? console;
  if (typeof a === "string") return out[level](a);
  const { err, ...rest } = a as { err?: unknown };
  const extra = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : "";
  out[level](`${b}${extra}${err ? `\n${err instanceof Error ? err.stack : String(err)}` : ""}`);
};
export const log = { info: logger("info"), warn: logger("warn"), error: logger("error") };

export interface Upload { filename: string; mimetype: string; truncated: boolean; toBuffer(): Promise<Buffer> }

/** The first file of a multipart request. Strapi has already written it to a temporary file. */
export function uploadedFile(ctx: Ctx, { maxBytes }: { maxBytes: number }): Upload | undefined {
  if (!ctx.get("content-type").startsWith("multipart/")) throw new HttpError(406, "the request is not multipart");
  const f = Object.values(ctx.request.files ?? {}).flat()[0];
  if (!f) return undefined;
  const truncated = f.size > maxBytes;
  return {
    filename: f.originalFilename ?? "",
    mimetype: f.mimetype ?? "application/octet-stream",
    truncated,
    toBuffer: async () => {
      if (truncated) throw new HttpError(413, "request file too large");
      return readFile(f.filepath);
    },
  };
}

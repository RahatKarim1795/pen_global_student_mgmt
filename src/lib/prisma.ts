import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrisma() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  // Supabase transaction pooler (port 6543). One connection per serverless instance.
  const adapter = new PrismaPg({ connectionString, max: 1 });
  return new PrismaClient({ adapter });
}

const base = globalForPrisma.prisma ?? createPrisma();

// Reuse one client across hot reloads in dev to avoid exhausting connections.
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = base;

// The JS query engine calls `new Date()` while a query runs. Cache Components
// treats that as a prerender error unless the render has already opted into
// request time. Outside Next (the seed script) this is a no-op.
async function markRequestTime() {
  if (!process.env.NEXT_RUNTIME) return;
  const { io } = await import("next/cache");
  await io();
}

const wrapped = new WeakMap<object, object>();

function wrap(value: object): object {
  const existing = wrapped.get(value);
  if (existing) return existing;

  const proxy = new Proxy(value, {
    get(target, prop, receiver) {
      const child = Reflect.get(target, prop, receiver);
      if (typeof child === "function") {
        return (...args: unknown[]) => {
          const run = () => Reflect.apply(child, target, args);
          if (!process.env.NEXT_RUNTIME) return run();
          return markRequestTime().then(run);
        };
      }
      if (child && typeof child === "object") return wrap(child);
      return child;
    },
  });

  wrapped.set(value, proxy);
  return proxy;
}

export const prisma = wrap(base) as PrismaClient;

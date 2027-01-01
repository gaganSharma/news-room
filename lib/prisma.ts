import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

const PLACEHOLDER_MARKERS = [
  "replace-with",
  "[PROJECT-REF]",
  "[YOUR-PASSWORD]",
  "[REGION]",
];

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  return !PLACEHOLDER_MARKERS.some((marker) => url.includes(marker));
}

function getPrismaClient(): PrismaClient {
  const currentUrl = process.env.DATABASE_URL?.trim();

  if (
    globalForPrisma.prisma &&
    globalForPrisma.prismaUrl === currentUrl
  ) {
    return globalForPrisma.prisma;
  }

  if (globalForPrisma.prisma) {
    void globalForPrisma.prisma.$disconnect().catch(() => {});
  }

  const client = new PrismaClient({
    ...(currentUrl ? { datasourceUrl: currentUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  globalForPrisma.prisma = client;
  globalForPrisma.prismaUrl = currentUrl;

  return client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

import "server-only";
import { prisma } from "@/lib/prisma";

export async function getSettings() {
  return (
    (await prisma.settings.findUnique({ where: { id: 1 } })) ??
    prisma.settings.create({ data: { id: 1 } })
  );
}

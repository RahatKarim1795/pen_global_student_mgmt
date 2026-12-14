import { Currency } from "@/generated/prisma/enums";
import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { isValidTimezone } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const settingsSchema = z.object({
  currency: z.enum(Currency, { error: "Choose a currency." }),
  timezone: z.string({ error: "Choose a timezone." }).trim().min(1, "Choose a timezone."),
});

export async function PATCH(request: Request) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, settingsSchema);
  if (response) return response;
  if (!isValidTimezone(data.timezone)) {
    return jsonError(400, "Please check the highlighted fields.", {
      timezone: ["Choose a valid timezone."],
    });
  }

  try {
    const settings = await prisma.settings.upsert({
      where: { id: 1 },
      create: { id: 1, currency: data.currency, timezone: data.timezone },
      update: { currency: data.currency, timezone: data.timezone },
    });
    return Response.json({ currency: settings.currency, timezone: settings.timezone });
  } catch (error) {
    return handleError(error);
  }
}

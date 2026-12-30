import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

const updateUserSchema = z.object({
  role: z.enum(["READER", "EDITOR", "ADMIN"]).optional(),
  isSuspended: z.boolean().optional(),
  beat: z.string().trim().max(120).nullable().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, error } = await requireActor(["ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = updateUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid user update payload" },
        { status: 400 }
      );
    }

    if (
      id === actor.id &&
      (parsed.data.role !== undefined && parsed.data.role !== "ADMIN")
    ) {
      return NextResponse.json(
        { error: "You cannot demote your own admin role" },
        { status: 400 }
      );
    }

    if (id === actor.id && parsed.data.isSuspended === true) {
      return NextResponse.json(
        { error: "You cannot suspend your own account" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.isSuspended !== undefined
          ? { isSuspended: parsed.data.isSuspended }
          : {}),
        ...(parsed.data.beat !== undefined ? { beat: parsed.data.beat } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isSuspended: true,
        beat: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json(
      { error: "Unable to update user" },
      { status: 500 }
    );
  }
}

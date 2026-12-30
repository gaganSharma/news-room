import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";
import { slugify } from "@/lib/sanitize";

const createSectionSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(10),
});

const patchSectionSchema = z.object({
  id: z.string().cuid(),
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(200).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function POST(req: Request) {
  const { error } = await requireActor(["ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const raw = await req.json();
  const parsed = createSectionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid section" },
      { status: 400 }
    );
  }

  const slug = slugify(parsed.data.name);
  if (!slug) {
    return NextResponse.json(
      { error: "Section name must contain letters or numbers" },
      { status: 400 }
    );
  }

  try {
    const section = await prisma.section.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? null,
        sortOrder: parsed.data.sortOrder,
      },
    });
    return NextResponse.json({ section }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "A section with that name or slug already exists" },
      { status: 409 }
    );
  }
}

export async function PATCH(req: Request) {
  const { error } = await requireActor(["ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const raw = await req.json();
  const parsed = patchSectionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid section update" },
      { status: 400 }
    );
  }

  const section = await prisma.section.update({
    where: { id: parsed.data.id },
    data: {
      ...(parsed.data.isActive !== undefined
        ? { isActive: parsed.data.isActive }
        : {}),
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.sortOrder !== undefined
        ? { sortOrder: parsed.data.sortOrder }
        : {}),
    },
  });

  return NextResponse.json({ section });
}

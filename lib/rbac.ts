import type { Role } from "@prisma/client";
import { NextResponse, connection } from "next/server";
import { auth } from "@/auth";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export interface SessionActor {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  isSuspended: boolean;
}

export async function getCurrentActor(): Promise<SessionActor | null> {
  await connection();
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  if (!isDatabaseConfigured()) {
    return {
      id: session.user.id,
      name: session.user.name ?? "Reader",
      email: session.user.email ?? "",
      image: session.user.image ?? null,
      role: session.user.role ?? "READER",
      isSuspended: Boolean(session.user.isSuspended),
    };
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        isSuspended: true,
      },
    });
    return dbUser;
  } catch {
    return null;
  }
}

export async function requireActor(allowedRoles?: Role[]): Promise<
  | { actor: SessionActor; error: null }
  | { actor: null; error: NextResponse }
> {
  const actor = await getCurrentActor();
  if (!actor) {
    return {
      actor: null,
      error: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  if (actor.isSuspended) {
    return {
      actor: null,
      error: NextResponse.json(
        { error: "Account is suspended" },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(actor.role)) {
    return {
      actor: null,
      error: NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      ),
    };
  }

  return { actor, error: null };
}

export function isEditorOrAdmin(role?: Role | null): boolean {
  return role === "EDITOR" || role === "ADMIN";
}

// src/middleware/auth.ts

import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";

export type AppRouteHandler<Params = Record<string, string>> = (
  req: Request,
  ctx: { params: Params }
) => Promise<Response>;

export function requireAuth<Params = Record<string, string>>(
  handler: AppRouteHandler<Params>
): AppRouteHandler<Params> {
  return async (req, ctx) => {
    const user = await currentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = user.publicMetadata?.role as string | undefined;
    if (!role) {
      return NextResponse.json(
        { error: "No role assigned in Clerk metadata" },
        { status: 403 }
      );
    }

    // You could stick the user in ctx if needed, but for now just enforce auth
    return handler(req, ctx);
  };
}

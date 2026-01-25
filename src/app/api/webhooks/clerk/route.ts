// src/app/api/webhooks/clerk/route.ts
import { NextResponse, NextRequest } from "next/server";
import { WebhookEvent } from "@clerk/nextjs/server";
import { Webhook } from "svix";
import prisma from "@/lib/prisma"; // Assumed path to your Prisma client
import { headers } from "next/headers";

// The secret is necessary to verify the request is genuinely from Clerk
const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

/**
 * Handles incoming POST requests from Clerk webhooks.
 * This route is public and must be protected by Svix signature verification.
 */
export async function POST(req: NextRequest) {
  if (!WEBHOOK_SECRET) {
    console.error("WEBHOOK_SECRET is not configured. Webhooks are insecure.");
    return NextResponse.json(
      { error: "Internal Server Error: Missing Webhook Secret" },
      { status: 500 }
    );
  }

  // 1. Extract necessary headers for Svix verification
  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    console.warn("Webhook Error: Missing required Svix headers.");
    return NextResponse.json(
      { error: "Missing Svix headers" },
      { status: 400 }
    );
  }

  // 2. Get the raw body text for signature verification
  const payload = await req.text();

  // 3. Verify the signature
  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: WebhookEvent;

  try {
    evt = wh.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("Webhook Error: Signature verification failed.", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // 4. Process the verified event
  const { id } = evt.data;
  const eventType = evt.type;

  console.log(
    `[CLERK WEBHOOK] Received event: ${eventType} for Clerk ID: ${id}`
  );

  if (eventType === "user.created") {
    // A new user has signed up. Create the record in Postgres.
    const email = evt.data.email_addresses[0].email_address;
    // Concatenate names or fall back to an empty string
    const name = `${evt.data.first_name || ""} ${
      evt.data.last_name || ""
    }`.trim();
    // Default new users (who didn't sign up via the Admin flow) to STAFF role
    const role =
      (evt.data.public_metadata.role as string | undefined) || "STAFF";

    try {
      const dbUser = await prisma.user.create({
        data: {
          id: id!,
          email: email,
          name: name,
          role: role.toUpperCase(), // Match your Prisma Enum (ADMIN, STAFF)
        },
      });
      console.log(
        `[CLERK WEBHOOK SUCCESS] User ${id} created in Postgres with role ${dbUser.role}.`
      );
      return new Response("User Created", { status: 201 });
    } catch (dbError) {
      console.error(
        `[CLERK WEBHOOK DB FAIL] Failed to create user ${id} in Postgres:`,
        dbError
      );
      return NextResponse.json(
        { error: "Database creation failed" },
        { status: 500 }
      );
    }
  } else if (eventType === "user.updated") {
    // A user's details (or role via Admin dashboard) have changed.
    const email = evt.data.email_addresses[0]?.email_address;
    const name = `${evt.data.first_name || ""} ${
      evt.data.last_name || ""
    }`.trim();
    const role = evt.data.public_metadata.role as string | undefined;

    if (!id)
      return NextResponse.json(
        { error: "Missing ID for update" },
        { status: 400 }
      );

    try {
      const dbUser = await prisma.user.update({
        where: { id: id },
        data: {
          ...(email && { email }),
          ...(name && { name }),
          ...(role && { role: role.toUpperCase() }),
        },
      });
      console.log(
        `[CLERK WEBHOOK SUCCESS] User ${id} updated in Postgres. New role: ${dbUser.role}.`
      );
      return new Response("User Updated", { status: 200 });
    } catch (dbError) {
      console.error(
        `[CLERK WEBHOOK DB FAIL] Failed to update user ${id} in Postgres:`,
        dbError
      );
      return NextResponse.json(
        { error: "Database update failed" },
        { status: 500 }
      );
    }
  } else if (eventType === "user.deleted") {
    // User deleted their account or was deleted by an Admin.
    if (!id)
      return NextResponse.json(
        { error: "Missing ID for deletion" },
        { status: 400 }
      );

    try {
      // Cascade delete is crucial here. Delete related records first if necessary.
      // Your schema links Student to User, so handle Student deletion first.
      await prisma.student.deleteMany({
        where: { createdById: id },
      });

      await prisma.user.delete({ where: { id: id } });

      console.log(
        `[CLERK WEBHOOK SUCCESS] User ${id} and related data deleted from Postgres.`
      );
      return new Response("User Deleted", { status: 200 });
    } catch (dbError) {
      // Log error but return 200/202 to Clerk to prevent retries if DB record was already gone.
      console.warn(
        `[CLERK WEBHOOK DB WARN] Failed to fully delete user ${id} (record might not exist):`,
        dbError
      );
      return new Response("User Deletion Acknowledged", { status: 202 });
    }
  }

  // For any other event type we don't handle, return 200/OK so Clerk doesn't retry
  return NextResponse.json(
    { message: `Event type ${eventType} acknowledged` },
    { status: 200 }
  );
}

// Next.js config to prevent the default body parser, necessary for Svix verification.
export const config = {
  runtime: "nodejs",
};

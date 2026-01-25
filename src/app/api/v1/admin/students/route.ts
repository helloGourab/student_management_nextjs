// src/app/api/v1/admin/students/route.ts
import { NextResponse } from "next/server";
import { requireRole } from "@/middleware/role";
import prisma from "@/lib/prisma";
import { clerkClient } from "@/lib/clerk";
import { Prisma } from "@prisma/client";
import type { User as ClerkUser } from "@clerk/backend";

// POST /api/v1/admin/students → Admin creates a new Student
export const POST = requireRole(["ADMIN"], async (req) => {
  const body = await req.json();
  const { email, password, name, departmentId } = body;

  if (!email || !password || !name || !departmentId) {
    console.warn(
      "[API v1/admin/students POST] Missing required fields in request."
    );
    return NextResponse.json(
      { error: "Missing required fields: email, password, name, departmentId" },
      { status: 400 }
    );
  }

  let clerkUser: ClerkUser;
  try {
    // 1. Create Clerk user with required metadata (role)
    clerkUser = await clerkClient.users.createUser({
      emailAddress: [email],
      password,
      publicMetadata: { role: "STUDENT" },
    });
    console.log(
      `[API v1/admin/students POST] Clerk user created: ${clerkUser.id}`
    );

    const userId = clerkUser.id;

    // 2. Use a transaction to create records in both User and Student tables
    const [dbUser, studentProfile] = await prisma.$transaction([
      // Create the base User identity record
      prisma.user.create({
        data: {
          id: userId,
          email: email,
          role: "STUDENT",
        },
      }),
      // Create the 1:1 Student profile record
      prisma.student.create({
        data: {
          userId: userId,
          name: name,
          departmentId: departmentId,
        },
      }),
    ]);

    console.log(
      `[API v1/admin/students POST] Student ${userId} successfully synced to Postgres.`
    );

    return NextResponse.json(
      {
        user: {
          id: dbUser.id,
          email: dbUser.email,
          role: dbUser.role,
        },
        studentProfile,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "[API v1/admin/students POST] Error creating student:",
      error
    );

    // Attempt to clean up the Clerk user if the DB transaction fails
    if (clerkUser) {
      await clerkClient.users.deleteUser(clerkUser.id).catch((e) => {
        console.error(
          `[API v1/admin/students POST] CRITICAL: Failed to clean up Clerk user ${clerkUser.id}`,
          e
        );
      });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "Email already exists." },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { error: "Internal server error during student creation." },
      { status: 500 }
    );
  }
});

// GET /api/v1/admin/students → Admin lists all Students
export const GET = requireRole(["ADMIN"], async () => {
  try {
    // Fetch all Student profiles, including their base User info and Department
    const students = await prisma.student.findMany({
      select: {
        userId: true,
        name: true,
        enrolledAt: true,
        department: { select: { name: true } },
        user: { select: { email: true, role: true, createdAt: true } },
      },
      orderBy: { enrolledAt: "asc" },
    });

    console.log(
      `[API v1/admin/students GET] Successfully returned ${students.length} student records.`
    );
    return NextResponse.json({ students });
  } catch (error) {
    console.error(
      "[API v1/admin/students GET] Database error when listing students:",
      error
    );
    return NextResponse.json(
      { error: "Internal server error while fetching student list." },
      { status: 500 }
    );
  }
});

// app/api/v1/departments/route.ts
import { NextResponse } from "next/server";
import { requireAuth } from "@/middleware/auth"; // Using the generic requireAuth middleware
import prisma from "@/lib/prisma";

// GET /api/v1/departments → Fetches all departments (Requires any authenticated user)
export const GET = requireAuth(async () => {
  try {
    // Fetch all departments
    const departments = await prisma.department.findMany({
      select: {
        id: true,
        name: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    });

    console.log(
      `[API v1/departments GET] Successfully returned ${departments.length} departments.`
    );
    return NextResponse.json({ departments });
  } catch (error) {
    console.error(
      "[API v1/departments GET] Database error when listing departments:",
      error
    );
    return NextResponse.json(
      { error: "Internal server error while fetching departments." },
      { status: 500 }
    );
  }
});

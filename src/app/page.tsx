// app/page.tsx
"use client";

import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Landing from "@/components/Landing";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  const { user, isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const role = user?.publicMetadata?.role;

  // --- Handle redirects centrally ---
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    if (role === "ADMIN") {
      router.push("/admin/dashboard");
    } else if (role === "STUDENT") {
      router.push("/student");
    }
  }, [isLoaded, isSignedIn, role, router]);

  // --- Loading state ---
  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] bg-gray-50">
        <Card className="p-6 flex items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
          <CardContent className="p-0 text-gray-600 text-lg">
            Loading authentication...
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Not signed in ---
  if (!isSignedIn) {
    return <Landing />;
  }

  // --- Fallback while redirecting or if role is weird ---
  if (role !== "ADMIN" && role !== "STUDENT") {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <Card className="max-w-lg w-full border border-yellow-200 bg-white p-8 text-center shadow-md">
          <CardContent className="space-y-3">
            <h1 className="text-2xl font-bold text-yellow-600">
              Access Denied
            </h1>
            <p className="text-gray-600">
              Your role:{" "}
              <span className="font-semibold bg-gray-200 px-2 py-1 rounded-md">
                {String(role || "None")}
              </span>
            </p>
            <p className="text-sm text-gray-500">
              You do not have access to this page.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- While redirecting (short flash) ---
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
      <Loader2 className="animate-spin h-6 w-6 text-indigo-500" />
      <span className="ml-3 text-gray-600 text-lg">Redirecting...</span>
    </div>
  );
}

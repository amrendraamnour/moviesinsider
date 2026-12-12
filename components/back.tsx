"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export default function BackButton({ className }: { className?: string }) {
  const router = useRouter();

  return (
    <Button
      className={cn("gap-1.5", className)}
      variant="outline"
      size="sm"
      onClick={() => router.back()}
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      Go Back
    </Button>
  );
}

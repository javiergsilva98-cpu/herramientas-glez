"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getNextPath } from "@/lib/next-path";

export function SignUpLink() {
  const next = getNextPath(useSearchParams());

  return (
    <Link
      href={`/login/crear?next=${encodeURIComponent(next)}`}
      className="text-center text-sm text-neutral-500 underline underline-offset-2"
    >
      Crear cuenta
    </Link>
  );
}

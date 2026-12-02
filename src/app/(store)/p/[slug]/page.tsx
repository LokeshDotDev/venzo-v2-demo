import type { Metadata } from "next";
import { findBySlug } from "@/lib/holler-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const prod = findBySlug(slug);
  return {
    title: prod
      ? `VENZO — ${prod.name}`
      : "VENZO — Dress Sharp. Stay Unforgettable.",
    description: prod?.blurb,
  };
}

export default function ProductPage() {
  return null;
}

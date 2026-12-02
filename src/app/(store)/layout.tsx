import React from "react";
import { StorefrontShell } from "@/components/StorefrontShell";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <StorefrontShell />
      {children}
    </>
  );
}

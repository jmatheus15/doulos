"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/atoms/ui/button";

export function LogoutButton() {
  return (
    <Button variant="ghost" size="icon" aria-label="Sair" title="Sair" onClick={() => signOut({ callbackUrl: "/login" })}>
      <LogOut aria-hidden />
    </Button>
  );
}

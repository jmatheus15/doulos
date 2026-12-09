import type { Role, SessionUser } from "@/types";

declare module "next-auth" {
  interface Session {
    user: SessionUser;
    version?: number; // User.sessionVersion quando o login foi feito (ADR 0026)
  }
  interface User {
    role: Role;
    remember?: boolean;
    version?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    remember?: boolean;
    version?: number;
  }
}

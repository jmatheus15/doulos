import type { NextAuthOptions } from "next-auth";
import { encode } from "next-auth/jwt";
import Credentials from "next-auth/providers/credentials";
import { verifyCredentials } from "@/lib/services/users";

export const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30; // 30 dias
export const SHORT_MAX_AGE = 60 * 60 * 12; // 12 h sem uso

export const authOptions: NextAuthOptions = {
  // maxAge do cookie; a validade real do token depende de "lembrar de mim" (jwt.encode abaixo)
  session: { strategy: "jwt", maxAge: REMEMBER_MAX_AGE },
  jwt: {
    encode: (params) => encode({ ...params, maxAge: params.token?.remember ? REMEMBER_MAX_AGE : SHORT_MAX_AGE }),
  },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "E-mail e senha",
      credentials: { email: { type: "email" }, password: { type: "password" }, remember: { type: "text" } },
      authorize: async (credentials) => {
        const user = await verifyCredentials(credentials);
        return user && { ...user, remember: credentials?.remember === "true" };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.remember = user.remember;
        token.version = user.version;
      }
      return token;
    },
    session({ session, token }) {
      session.user = { id: token.id, role: token.role, name: token.name ?? "", email: token.email ?? "" };
      session.version = token.version;
      return session;
    },
  },
};

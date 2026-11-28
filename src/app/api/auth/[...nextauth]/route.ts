import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";
import { sessionCookieForBrowser } from "@/lib/remember";

const handler = NextAuth(authOptions);

async function route(req: Request, ctx: unknown) {
  return sessionCookieForBrowser(await handler(req, ctx));
}

export { route as GET, route as POST };

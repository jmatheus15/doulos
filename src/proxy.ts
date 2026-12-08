import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

// Primeira camada: barra antes de renderizar. As pages/actions verificam de novo no servidor.
export async function proxy(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const { pathname } = req.nextUrl;

  if (!token) {
    const url = new URL("/login", req.url);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/lider") && token.role !== "leader") {
    return NextResponse.redirect(new URL("/discipulo", req.url));
  }
  if (pathname.startsWith("/discipulo") && token.role !== "disciple") {
    return NextResponse.redirect(new URL("/lider", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/discipulo/:path*", "/lider/:path*", "/conta/:path*"] };

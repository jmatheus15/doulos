import Image from "next/image";
import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <Image src="/logo.svg" alt="" width={32} height={32} />
      <span className="text-lg">Doulos</span>
    </Link>
  );
}

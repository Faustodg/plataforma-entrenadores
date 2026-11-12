import Link from "next/link";
import { MARCA } from "@/lib/marca";

export default function LayoutAuth({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-8 font-display text-2xl font-extrabold">
        {MARCA.nombre}
      </Link>
      {children}
    </main>
  );
}

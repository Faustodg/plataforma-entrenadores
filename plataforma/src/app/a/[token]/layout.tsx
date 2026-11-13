import type { Metadata } from "next";

// El link del portal es secreto: no se indexa en buscadores ni se filtra
// como "referer" al tocar enlaces externos (por ejemplo, WhatsApp).
export const metadata: Metadata = {
  title: "Mi entrenamiento",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function LayoutPortal({ children }: LayoutProps<"/a/[token]">) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 print:max-w-none print:p-0">
      {children}
    </main>
  );
}

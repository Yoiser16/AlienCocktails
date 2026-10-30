import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Barra",
  robots: { index: false, follow: false },
};

export default function BarLayout({ children }: LayoutProps<"/barra">) {
  return <div className="ambient flex min-h-dvh flex-col">{children}</div>;
}

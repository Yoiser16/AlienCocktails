import Link from "next/link";
import { Button } from "@/ui/button";
import { UfoIcon } from "@/ui/icons";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center gap-5 px-4 py-24">
      <UfoIcon className="h-12 w-20 text-alien" />
      <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase">
        Esta página se la llevó el ovni
      </h1>
      <p className="text-ink-muted">La dirección no existe o el producto ya no está en la carta.</p>
      <Button asChild>
        <Link href="/menu">Ir a la carta</Link>
      </Button>
    </main>
  );
}

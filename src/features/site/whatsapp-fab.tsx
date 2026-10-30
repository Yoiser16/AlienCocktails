import { whatsappLink } from "@/domains/store/store.logic";
import { WhatsAppIcon } from "@/ui/icons";

export function WhatsAppFab({ phone }: { phone: string }) {
  return (
    <a
      href={whatsappLink(phone, "¡Hola Alien! Quiero hacer un pedido 👽")}
      className="fixed right-4 bottom-[calc(1rem+var(--cart-bar-height,0px))] z-40 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-void shadow-lg shadow-black/40 transition-[bottom] hover:scale-105"
      aria-label="Escríbenos por WhatsApp"
      rel="noopener"
      target="_blank"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}

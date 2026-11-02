import type { Metadata } from "next";
import { LegalPage } from "@/features/site/legal-page";

export const metadata: Metadata = { title: "Términos del servicio" };

export default function TermsPage() {
  return (
    <LegalPage title="Términos del servicio" updated="29 de octubre de 2026">
      <h2>Venta solo a mayores de edad</h2>
      <p>
        Casi todos nuestros productos contienen alcohol. Solo vendemos a mayores de 18 años. En
        domicilios y al recoger, <strong>quien recibe debe mostrar su cédula</strong>; si no es
        mayor de edad, no entregamos el pedido.
      </p>
      <h2>Precios y pedidos</h2>
      <p>
        Los precios están en pesos colombianos e incluyen impuestos. El valor final de tu pedido,
        con promociones y envío, lo ves antes de confirmar. Un pedido queda en firme cuando la barra
        lo acepta; si algo se agota, te avisamos y puedes cambiarlo o cancelarlo.
      </p>
      <h2>Promoción 2x1 de los miércoles</h2>
      <p>
        Aplica a granizados de 8, 12 y 16 oz pedidos un miércoles (hora de Colombia). Por cada dos
        granizados, el de menor precio base sale gratis. Los toppings extra y las jeringas se cobran
        normalmente.
      </p>
      <h2>Domicilios</h2>
      <p>
        El costo del envío depende de tu barrio y se muestra antes de confirmar. Los tiempos de
        entrega son estimados y pueden variar en horas de alta demanda.
      </p>
      <h2>Narguile</h2>
      <p>
        El servicio de narguile es solo en el local. Se deja la cédula o un depósito de $100.000, que
        se devuelve al terminar el servicio una vez se verifica el estado de la narguile.
      </p>
    </LegalPage>
  );
}

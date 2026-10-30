import type { Metadata } from "next";
import { LegalPage } from "@/features/site/legal-page";

export const metadata: Metadata = { title: "Consumo responsable" };

export default function ResponsibleDrinkingPage() {
  return (
    <LegalPage title="Consumo responsable" updated="29 de octubre de 2026">
      <p>Queremos que la pases de otro planeta y que llegues bien a casa. Por eso te pedimos:</p>
      <ul>
        <li>Si vas a manejar, no tomes. Pide el Sabor del mes, que va sin licor.</li>
        <li>Alterna con agua y come algo: el mekato también es parte del plan.</li>
        <li>Conoce tu límite. Un granizado de 16 oz con jeringas lleva bastante licor.</li>
        <li>No compres para menores de edad.</li>
      </ul>
      <p>
        <strong>
          Prohíbase el expendio de bebidas embriagantes a menores de edad. El exceso de alcohol es
          perjudicial para la salud.
        </strong>{" "}
        Ley 124 de 1994 y Ley 30 de 1986.
      </p>
    </LegalPage>
  );
}

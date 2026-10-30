import type { Metadata } from "next";
import { LegalPage } from "@/features/site/legal-page";

export const metadata: Metadata = { title: "Tratamiento de datos personales" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Tratamiento de datos personales" updated="29 de octubre de 2026">
      <p>
        Alien Ice Cocktails, ubicado en Niquía, Bello (Antioquia), es responsable del tratamiento de
        los datos personales que nos compartes al hacer un pedido, de acuerdo con la Ley 1581 de
        2012 y el Decreto 1377 de 2013.
      </p>
      <h2>Qué datos pedimos</h2>
      <ul>
        <li>Nombre y celular, para confirmar y entregar tu pedido.</li>
        <li>Dirección, barrio y referencia, solo en pedidos a domicilio.</li>
        <li>Comprobante de transferencia, si pagas por Nequi o Daviplata.</li>
      </ul>
      <h2>Para qué los usamos</h2>
      <p>
        Solo para preparar, entregar y cobrar tu pedido, y para contactarte si hay una novedad. No
        vendemos ni compartimos tus datos con terceros, salvo el domiciliario que lleva tu pedido.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes conocer, actualizar, corregir o pedir que eliminemos tus datos, y revocar esta
        autorización, escribiéndonos por WhatsApp o Instagram. Respondemos en un máximo de 15 días
        hábiles.
      </p>
      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Guardamos los datos de tus pedidos hasta por un año para atender reclamos y cumplir
        obligaciones contables. Después los eliminamos o anonimizamos.
      </p>
    </LegalPage>
  );
}

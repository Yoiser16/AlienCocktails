"use client";

import { Printer } from "lucide-react";
import { Button } from "@/ui/button";

export function PrintButton() {
  return (
    <Button size="sm" onClick={() => window.print()}>
      <Printer /> Imprimir
    </Button>
  );
}

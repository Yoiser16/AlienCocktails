import { describe, expect, it } from "vitest";
import { canTransition, isTerminal, nextStatus, trackingSteps } from "./order-status.logic";

describe("máquina de estados del pedido", () => {
  it("flujo feliz de domicilio", () => {
    expect(nextStatus("received", "delivery")).toBe("preparing");
    expect(nextStatus("preparing", "delivery")).toBe("ready");
    expect(nextStatus("ready", "delivery")).toBe("on_the_way");
    expect(nextStatus("on_the_way", "delivery")).toBe("delivered");
    expect(nextStatus("delivered", "delivery")).toBeNull();
  });

  it.each(["pickup", "table"] as const)("en %s, listo pasa directo a entregado", (mode) => {
    expect(nextStatus("ready", mode)).toBe("delivered");
    expect(canTransition("ready", "on_the_way", mode)).toBe(false);
  });

  it("un domicilio no se entrega sin salir", () => {
    expect(canTransition("ready", "delivered", "delivery")).toBe(false);
  });

  it("no permite saltos ni retrocesos", () => {
    expect(canTransition("received", "ready", "table")).toBe(false);
    expect(canTransition("ready", "preparing", "table")).toBe(false);
    expect(canTransition("delivered", "cancelled", "table")).toBe(false);
  });

  it("solo se rechaza un pedido recién recibido", () => {
    expect(canTransition("received", "rejected", "pickup")).toBe(true);
    expect(canTransition("preparing", "rejected", "pickup")).toBe(false);
    expect(canTransition("preparing", "cancelled", "pickup")).toBe(true);
  });

  it("estados terminales", () => {
    expect(isTerminal("delivered")).toBe(true);
    expect(isTerminal("rejected")).toBe(true);
    expect(isTerminal("ready")).toBe(false);
  });

  it("pasos de seguimiento por modalidad", () => {
    expect(trackingSteps("delivery")).toContain("on_the_way");
    expect(trackingSteps("table")).not.toContain("on_the_way");
  });
});

import { describe, expect, it } from "vitest";
import { qualityTier, type DeviceSignals } from "./quality";

const desktop: DeviceSignals = {
  reducedMotion: false,
  saveData: false,
  webgl: true,
  memoryGb: 8,
  cores: 8,
  coarsePointer: false,
};

describe("qualityTier", () => {
  it("escritorio con buena máquina: completo", () => {
    expect(qualityTier(desktop)).toBe(2);
  });

  it("movimiento reducido no apaga el 3D", () => {
    expect(qualityTier({ ...desktop, reducedMotion: true })).toBe(2);
  });

  it("celular: ligero", () => {
    expect(qualityTier({ ...desktop, coarsePointer: true, memoryGb: 4 })).toBe(1);
  });

  it("navegadores sin deviceMemory (Safari) no bajan a 0 por eso", () => {
    expect(qualityTier({ ...desktop, memoryGb: null, coarsePointer: true })).toBe(1);
  });

  it.each<[string, Partial<DeviceSignals>]>([
    ["ahorro de datos", { saveData: true }],
    ["sin WebGL", { webgl: false }],
    ["2 GB de memoria", { memoryGb: 2 }],
    ["2 núcleos", { cores: 2 }],
  ])("%s: sin 3D", (_, overrides) => {
    expect(qualityTier({ ...desktop, ...overrides })).toBe(0);
  });
});

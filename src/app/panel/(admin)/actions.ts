"use server";

import { redirect } from "next/navigation";
import * as menu from "@/domains/admin/admin-menu.service";
import * as ops from "@/domains/admin/admin-ops.service";
import * as staff from "@/domains/admin/admin-staff.service";
import type { FormResult } from "@/domains/admin/admin-menu.service";
import { signOutAdmin } from "@/domains/staff/staff.service";

type Prev = FormResult | null;

// Menú
export async function saveProductAction(_: Prev, form: FormData) {
  return menu.saveProduct(form);
}
export async function createProductAction(_: Prev, form: FormData) {
  const r = await menu.createProduct(form);
  if (r.ok && r.id) redirect(`/panel/menu/${r.id}`);
  return r;
}
export async function saveVariantAction(_: Prev, form: FormData) {
  return menu.saveVariant(form);
}
export async function deleteVariantAction(id: string, productId: string) {
  return menu.deleteVariant(id, productId);
}
export async function saveOptionGroupAction(_: Prev, form: FormData) {
  return menu.saveOptionGroup(form);
}
export async function deleteOptionGroupAction(id: string) {
  return menu.deleteOptionGroup(id);
}
export async function saveOptionAction(_: Prev, form: FormData) {
  return menu.saveOption(form);
}
export async function deleteOptionAction(id: string) {
  return menu.deleteOption(id);
}

// Operación
export async function saveSettingsAction(_: Prev, form: FormData) {
  return ops.saveSettings(form);
}
export async function saveHoursAction(_: Prev, form: FormData) {
  return ops.saveHours(form);
}
export async function addClosureAction(_: Prev, form: FormData) {
  return ops.addClosure(form);
}
export async function deleteClosureAction(date: string) {
  return ops.deleteClosure(date);
}
export async function saveZoneAction(_: Prev, form: FormData) {
  return ops.saveZone(form);
}
export async function addTablesAction(_: Prev, form: FormData) {
  return ops.addTables(form);
}
export async function setTableActiveAction(id: string, active: boolean) {
  return ops.setTableActive(id, active);
}
export async function rotateTableQrAction(id: string) {
  return ops.rotateTableQr(id);
}
export async function setPromotionActiveAction(id: string, active: boolean) {
  return ops.setPromotionActive(id, active);
}

// Personal
export async function createBarStaffAction(_: Prev, form: FormData) {
  return staff.createBarStaff(form);
}
export async function resetPinAction(_: Prev, form: FormData) {
  return staff.resetPin(form);
}
export async function setStaffActiveAction(id: string, active: boolean) {
  return staff.setStaffActive(id, active);
}
export async function revokeDeviceAction(id: string) {
  return staff.revokeDevice(id);
}

export async function signOutAction() {
  await signOutAdmin();
  redirect("/panel/ingresar");
}

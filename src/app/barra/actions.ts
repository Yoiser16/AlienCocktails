"use server";

import { redirect } from "next/navigation";
import {
  changeOrderStatus,
  loadAvailability,
  loadBoard,
  markOrderPaid,
  paymentProofUrl,
  setAvailability,
} from "@/domains/ordering/kitchen.service";
import { linkThisDevice, loginWithPin, logoutPin } from "@/domains/staff/staff.service";

export async function loadBoardAction() {
  return loadBoard();
}

export async function changeStatusAction(input: unknown) {
  return changeOrderStatus(input);
}

export async function markPaidAction(orderId: string) {
  return markOrderPaid(orderId);
}

export async function proofUrlAction(orderId: string) {
  return paymentProofUrl(orderId);
}

export async function loadAvailabilityAction() {
  return loadAvailability();
}

export async function setAvailabilityAction(input: unknown) {
  return setAvailability(input);
}

export async function pinLoginAction(staffId: string, pin: string) {
  const result = await loginWithPin(staffId, pin);
  if (result.ok) redirect("/barra/pedidos");
  return result;
}

export async function pinLogoutAction() {
  await logoutPin();
  redirect("/barra");
}

export async function linkDeviceAction(form: FormData) {
  const result = await linkThisDevice(String(form.get("name") ?? ""));
  if (result.ok) redirect("/barra");
  return result;
}

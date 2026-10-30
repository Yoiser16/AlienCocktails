"use server";

import { placeOrder, quoteCheckout } from "@/domains/ordering/order.service";

export async function quoteAction(input: unknown) {
  return quoteCheckout(input);
}

export async function placeOrderAction(input: unknown) {
  return placeOrder(input);
}

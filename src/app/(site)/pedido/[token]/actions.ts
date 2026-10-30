"use server";

import { getTracking, uploadPaymentProof } from "@/domains/ordering/tracking.service";

export async function refreshTrackingAction(token: string) {
  return getTracking(token);
}

export async function uploadProofAction(token: string, form: FormData) {
  const file = form.get("proof");
  return uploadPaymentProof(token, file instanceof File ? file : null);
}

/**
 * OpenClaw is a separate, self-hosted multi-channel patient messaging
 * gateway. It can reach patients on WhatsApp or Telegram (the channel is
 * chosen per patient based on their preference on file). This file is a
 * deliberately isolated STUB so the rest of the app has a single, obvious
 * seam to wire the real integration into later.
 *
 * IMPORTANT: the on-screen escalation flow MUST NOT depend on this call
 * succeeding. It is fire-and-forget. The demo simulates the patient reply
 * locally regardless of whether OpenClaw actually delivered anything.
 *
 * Test number for the eventual real integration: 01124215639
 */
export type OpenClawChannel = "WhatsApp" | "Telegram";

export async function sendViaOpenClaw(
  patientPhone: string,
  message: string,
  channel: OpenClawChannel = "WhatsApp",
): Promise<{ ok: boolean }> {
  // TODO: replace with a fetch() to the self-hosted OpenClaw gateway.
  //   await fetch(process.env.OPENCLAW_URL!, {
  //     method: "POST",
  //     body: JSON.stringify({ channel, to: patientPhone, message }),
  //   })
  if (typeof console !== "undefined") {
    console.info(`[OpenClaw stub · ${channel}] →`, patientPhone, message);
  }
  return { ok: true };
}

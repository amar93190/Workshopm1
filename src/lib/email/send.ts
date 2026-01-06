import "server-only";
import { Resend } from "resend";
import { buildEstimateEmail, type EstimateEmailPayload } from "@/lib/email/templates";

const resendApiKey = process.env.RESEND_API_KEY;

if (!resendApiKey) {
  throw new Error("Missing RESEND_API_KEY.");
}

const resend = new Resend(resendApiKey);

export const sendEstimateEmail = async (payload: EstimateEmailPayload) => {
  const from = process.env.EMAIL_FROM ?? "Terroir Society <devis@domaine.com>";
  const replyTo = process.env.EMAIL_REPLY_TO;
  const { subject, html, text } = buildEstimateEmail(payload);

  return resend.emails.send({
    from,
    to: payload.lead.email,
    subject,
    html,
    text,
    replyTo,
  });
};

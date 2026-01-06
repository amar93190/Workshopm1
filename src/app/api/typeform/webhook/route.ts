import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { TypeformWebhookSchema } from "@/lib/validators/typeform";
import { computeEstimate, type InputEstimate } from "@/lib/pricing/engine";
import {
  DELIVERY_TYPES,
  PRODUCT_TYPES,
  STANDINGS,
  type DeliveryType,
  type ProductType,
  type Standing,
} from "@/lib/pricing/config";
import { sendEstimateEmail } from "@/lib/email/send";

export const runtime = "nodejs";

const getAnswerValue = (answers: Array<{ field: { ref?: string }; type: string }>, ref: string) =>
  answers.find((answer) => answer.field.ref === ref);

const normalizeLabel = (label: string) =>
  label
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_")
    .replace(/-+/g, "_");

const asProductType = (value?: string): ProductType =>
  PRODUCT_TYPES.includes(value as ProductType) ? (value as ProductType) : "vin";

const asStanding = (value?: string): Standing =>
  STANDINGS.includes(value as Standing) ? (value as Standing) : "decouverte";

const asDeliveryType = (value?: string): DeliveryType =>
  DELIVERY_TYPES.includes(value as DeliveryType) ? (value as DeliveryType) : "groupee";

const mapOptions = (labels?: string[]) => {
  if (!labels || labels.length === 0) return undefined;
  const normalized = labels.map(normalizeLabel);
  return {
    personnalisation: normalized.includes("personnalisation"),
    carte: normalized.includes("carte"),
    message: normalized.includes("message"),
    packaging_premium: normalized.includes("packaging_premium"),
  };
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = TypeformWebhookSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
  }

  const { form_response: response } = parsed.data;
  const responseId = response.token;

  const existing = await supabaseServer
    .from("lead_events")
    .select("id, payload")
    .eq("type", "ESTIMATE_CREATED")
    .filter("payload->>response_id", "eq", responseId)
    .maybeSingle();

  if (existing.data) {
    const payload = existing.data.payload as { lead_id?: string; estimate_id?: string };
    return NextResponse.json({
      ok: true,
      leadId: payload?.lead_id,
      estimateId: payload?.estimate_id,
    });
  }

  const answers = response.answers;
  const company = getAnswerValue(answers, "company_name") as
    | { text?: string }
    | undefined;
  const contact = getAnswerValue(answers, "contact_name") as
    | { text?: string }
    | undefined;
  const email = getAnswerValue(answers, "email") as { email?: string } | undefined;
  const phone = getAnswerValue(answers, "phone") as
    | { phone_number?: string }
    | undefined;
  const quantity = getAnswerValue(answers, "quantity") as
    | { number?: number }
    | undefined;
  const product = getAnswerValue(answers, "product_type") as
    | { choice?: { label?: string } }
    | undefined;
  const standing = getAnswerValue(answers, "standing") as
    | { choice?: { label?: string } }
    | undefined;
  const delivery = getAnswerValue(answers, "delivery_type") as
    | { choice?: { label?: string } }
    | undefined;
  const options = getAnswerValue(answers, "options") as
    | { choices?: { labels?: string[] } }
    | undefined;

  if (!company?.text || !contact?.text || !email?.email || !quantity?.number) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }

  const input: InputEstimate = {
    quantity: quantity.number,
    product_type: asProductType(normalizeLabel(product?.choice?.label ?? "vin")),
    standing: asStanding(normalizeLabel(standing?.choice?.label ?? "decouverte")),
    delivery_type: asDeliveryType(normalizeLabel(delivery?.choice?.label ?? "groupee")),
    options: mapOptions(options?.choices?.labels),
  };

  const estimate = computeEstimate(input);

  const leadLookup = await supabaseServer
    .from("leads")
    .select("id")
    .eq("email", email.email)
    .eq("company_name", company.text)
    .maybeSingle();

  if (leadLookup.error) {
    return NextResponse.json({ ok: false, error: leadLookup.error.message }, { status: 500 });
  }

  const leadId = leadLookup.data?.id;

  const lead = leadId
    ? leadLookup
    : await supabaseServer
        .from("leads")
        .insert({
          company_name: company.text,
          contact_name: contact.text,
          email: email.email,
          phone: phone?.phone_number,
          source: "typeform",
        })
        .select("id")
        .single();

  if (lead.error) {
    return NextResponse.json({ ok: false, error: lead.error.message }, { status: 500 });
  }

  const estimateInsert = await supabaseServer
    .from("estimates")
    .insert({
      lead_id: lead.data.id,
      quantity: estimate.quantity,
      product_type: estimate.product_type,
      standing: estimate.standing,
      delivery_type: estimate.delivery_type,
      options: estimate.options,
      unit_price_ht: estimate.unit_price_ht,
      options_ht: estimate.options_ht,
      delivery_ht: estimate.delivery_ht,
      discount_rate: estimate.discount_rate,
      total_ht: estimate.total_ht,
      tva_amount: estimate.tva_amount,
      total_ttc: estimate.total_ttc,
      currency: estimate.currency,
    })
    .select("id")
    .single();

  if (estimateInsert.error) {
    return NextResponse.json({ ok: false, error: estimateInsert.error.message }, { status: 500 });
  }

  await supabaseServer.from("lead_events").insert({
    lead_id: lead.data.id,
    type: "ESTIMATE_CREATED",
    payload: {
      response_id: responseId,
      lead_id: lead.data.id,
      estimate_id: estimateInsert.data.id,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const pdfUrl = `${appUrl}/api/estimates/${estimateInsert.data.id}/pdf`;

  await sendEstimateEmail({
    lead: {
      company_name: company.text,
      contact_name: contact.text,
      email: email.email,
    },
    estimate,
    estimateId: estimateInsert.data.id,
    pdfUrl,
  });

  return NextResponse.json({
    ok: true,
    leadId: lead.data.id,
    estimateId: estimateInsert.data.id,
  });
}

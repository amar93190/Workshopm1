import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { renderEstimatePdf } from "@/lib/pdf/render";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const { id } = params;

  const estimate = await supabaseServer
    .from("estimates")
    .select("*, leads(*)")
    .eq("id", id)
    .maybeSingle();

  if (estimate.error || !estimate.data) {
    return NextResponse.json({ ok: false, error: "Estimate not found" }, { status: 404 });
  }

  const leadRecord = Array.isArray(estimate.data.leads)
    ? estimate.data.leads[0]
    : estimate.data.leads;

  if (!leadRecord) {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }

  const lead = leadRecord as {
    company_name: string;
    contact_name: string;
    email: string;
  };

  const pdf = await renderEstimatePdf({
    estimateId: estimate.data.id,
    createdAt: estimate.data.created_at,
    lead,
    estimate: {
      quantity: estimate.data.quantity,
      product_type: estimate.data.product_type,
      standing: estimate.data.standing,
      delivery_type: estimate.data.delivery_type,
      options: estimate.data.options ?? undefined,
      unit_price_ht: Number(estimate.data.unit_price_ht),
      options_ht: Number(estimate.data.options_ht),
      delivery_ht: Number(estimate.data.delivery_ht),
      discount_rate: Number(estimate.data.discount_rate),
      total_ht: Number(estimate.data.total_ht),
      tva_amount: Number(estimate.data.tva_amount),
      total_ttc: Number(estimate.data.total_ttc),
      currency: estimate.data.currency,
    },
  });

  return new NextResponse(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename=estimate-${id}.pdf`,
    },
  });
}

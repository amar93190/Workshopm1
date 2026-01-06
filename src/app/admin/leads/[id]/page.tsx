import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { sendEstimateEmail } from "@/lib/email/send";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const STATUSES = ["NEW", "QUALIFIED", "QUOTE_SENT", "NEGOTIATION", "WON", "LOST"] as const;

type PageProps = { params: { id: string } };

const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
  }).format(amount);

export default async function LeadDetailPage({ params }: PageProps) {
  const lead = await supabaseServer
    .from("leads")
    .select("*")
    .eq("id", params.id)
    .maybeSingle();

  if (!lead.data) {
    return <div className="p-8">Lead introuvable.</div>;
  }

  const estimates = await supabaseServer
    .from("estimates")
    .select("*")
    .eq("lead_id", params.id)
    .order("created_at", { ascending: false });

  if (estimates.error) {
    return <div className="p-8">Erreur: {estimates.error.message}</div>;
  }

  async function updateStatus(formData: FormData) {
    "use server";
    const status = String(formData.get("status"));
    if (!STATUSES.includes(status as (typeof STATUSES)[number])) return;

    await supabaseServer.from("leads").update({ status }).eq("id", params.id);
    revalidatePath(`/admin/leads/${params.id}`);
  }

  async function resendEstimate(formData: FormData) {
    "use server";
    const estimateId = String(formData.get("estimateId"));
    const estimate = await supabaseServer.from("estimates").select("*").eq("id", estimateId).single();
    if (!estimate.data) return;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const pdfUrl = `${appUrl}/api/estimates/${estimate.data.id}/pdf`;

    await sendEstimateEmail({
      lead: {
        company_name: lead.data.company_name,
        contact_name: lead.data.contact_name,
        email: lead.data.email,
      },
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
      estimateId: estimate.data.id,
      pdfUrl,
    });
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{lead.data.company_name}</h1>
        <p className="text-muted-foreground">{lead.data.contact_name}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>Email: {lead.data.email}</div>
          <div>Telephone: {lead.data.phone ?? "-"}</div>
          <div>Statut: <Badge variant="secondary">{lead.data.status}</Badge></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Changer le statut</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateStatus} className="flex items-center gap-3">
            <select name="status" defaultValue={lead.data.status} className="h-9 rounded-md border px-3 text-sm">
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <Button type="submit">Mettre a jour</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Devis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {(estimates.data ?? []).length === 0 ? (
            <div className="text-muted-foreground">Aucun devis</div>
          ) : (
            (estimates.data ?? []).map((estimate) => (
              <div key={estimate.id} className="flex items-center justify-between gap-4 border-b pb-4">
                <div>
                  <div className="font-medium">Devis {estimate.id}</div>
                  <div className="text-sm text-muted-foreground">
                    {new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" }).format(
                      new Date(estimate.created_at),
                    )}
                  </div>
                  <div className="text-sm">Total TTC: {formatCurrency(Number(estimate.total_ttc), estimate.currency)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <a className="text-sm underline" href={`/api/estimates/${estimate.id}/pdf`}>
                    PDF
                  </a>
                  <form action={resendEstimate}>
                    <input type="hidden" name="estimateId" value={estimate.id} />
                    <Button type="submit" variant="secondary">Renvoyer</Button>
                  </form>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

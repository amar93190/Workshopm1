import { supabaseServer } from "@/lib/supabase/server";
import { LeadsTable } from "@/components/admin/LeadsTable";

export const dynamic = "force-dynamic";

const getLatestEstimate = (
  estimates: Array<{ total_ttc: number | string; currency: string; created_at: string }> | null,
) => {
  if (!estimates || estimates.length === 0) return null;
  return estimates.sort((a, b) => (a.created_at > b.created_at ? -1 : 1))[0];
};

export default async function LeadsPage() {
  const { data, error } = await supabaseServer
    .from("leads")
    .select("*, estimates ( total_ttc, currency, created_at )")
    .order("created_at", { ascending: false });

  if (error) {
    return <div className="p-8">Erreur: {error.message}</div>;
  }

  const leads = (data ?? []).map((lead) => {
    const latest = getLatestEstimate(lead.estimates ?? null);
    return {
      id: lead.id as string,
      created_at: lead.created_at as string,
      company_name: lead.company_name as string,
      contact_name: lead.contact_name as string,
      email: lead.email as string,
      status: lead.status as string,
      total_ttc: latest?.total_ttc ? Number(latest.total_ttc) : null,
      currency: latest?.currency ?? "EUR",
    };
  });

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Leads</h1>
        <p className="text-muted-foreground">Suivi des prospects et dernier devis.</p>
      </div>
      <LeadsTable data={leads} />
    </div>
  );
}

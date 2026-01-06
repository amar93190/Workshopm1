import { supabaseServer } from "@/lib/supabase/server";
import { KPICharts } from "@/components/admin/KPICharts";

export const dynamic = "force-dynamic";

const formatDay = (date: Date) =>
  new Intl.DateTimeFormat("fr-FR", { month: "short", day: "2-digit" }).format(date);

export default async function AdminDashboardPage() {
  const today = new Date();
  const startDate = new Date();
  startDate.setDate(today.getDate() - 6);

  const { data: leads, error: leadsError } = await supabaseServer
    .from("leads")
    .select("created_at, status")
    .gte("created_at", startDate.toISOString());

  const { data: estimates, error: estimatesError } = await supabaseServer
    .from("estimates")
    .select("total_ttc, currency");

  if (leadsError || estimatesError) {
    return <div className="p-8">Erreur: {leadsError?.message ?? estimatesError?.message}</div>;
  }

  const leadsByDayMap = new Map<string, number>();
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    leadsByDayMap.set(formatDay(date), 0);
  }

  (leads ?? []).forEach((lead) => {
    const date = formatDay(new Date(lead.created_at as string));
    leadsByDayMap.set(date, (leadsByDayMap.get(date) ?? 0) + 1);
  });

  const leadsByDay = Array.from(leadsByDayMap.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  const statusDistribution = (leads ?? []).reduce<Record<string, number>>((acc, lead) => {
    const status = lead.status as string;
    acc[status] = (acc[status] ?? 0) + 1;
    return acc;
  }, {});

  const statusData = Object.entries(statusDistribution).map(([status, count]) => ({
    status,
    count,
  }));

  const total = (estimates ?? []).reduce((sum, estimate) => sum + Number(estimate.total_ttc), 0);
  const avgBasket = estimates && estimates.length ? total / estimates.length : 0;

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground">KPIs des 7 derniers jours.</p>
      </div>
      <KPICharts leadsByDay={leadsByDay} statusDistribution={statusData} avgBasket={avgBasket} />
    </div>
  );
}

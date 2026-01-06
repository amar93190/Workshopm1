import "server-only";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import type { OutputEstimate } from "@/lib/pricing/engine";
import type { LeadInfo } from "@/lib/email/templates";

export type PdfPayload = {
  estimateId: string;
  createdAt: string;
  lead: LeadInfo;
  estimate: OutputEstimate;
};

const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));

const renderHtml = ({ estimateId, createdAt, lead, estimate }: PdfPayload) => {
  const options = estimate.options
    ? Object.entries(estimate.options)
        .filter(([, enabled]) => enabled)
        .map(([key]) => key.replace(/_/g, " "))
        .join(", ")
    : "Aucune";

  const totals = {
    ht: formatCurrency(estimate.total_ht, estimate.currency),
    tva: formatCurrency(estimate.tva_amount, estimate.currency),
    ttc: formatCurrency(estimate.total_ttc, estimate.currency),
  };

  const validUntil = new Date(createdAt);
  validUntil.setDate(validUntil.getDate() + 14);

  return `
  <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; color: #111; padding: 32px; }
        h1 { margin-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { text-align: left; padding: 8px 0; border-bottom: 1px solid #eee; }
        .totals { margin-top: 16px; }
      </style>
    </head>
    <body>
      <h1>Estimation</h1>
      <p><strong>ID:</strong> ${estimateId}</p>
      <p><strong>Date:</strong> ${formatDate(createdAt)}</p>
      <p><strong>Valide jusqu'au:</strong> ${formatDate(validUntil.toISOString())}</p>
      <h2>Client</h2>
      <p>${lead.company_name}</p>
      <p>${lead.contact_name}</p>
      <p>${lead.email}</p>
      <h2>Details</h2>
      <table>
        <tbody>
          <tr><th>Quantite</th><td>${estimate.quantity}</td></tr>
          <tr><th>Produit</th><td>${estimate.product_type}</td></tr>
          <tr><th>Standing</th><td>${estimate.standing}</td></tr>
          <tr><th>Livraison</th><td>${estimate.delivery_type}</td></tr>
          <tr><th>Options</th><td>${options || "Aucune"}</td></tr>
          <tr><th>Prix unitaire HT</th><td>${formatCurrency(estimate.unit_price_ht, estimate.currency)}</td></tr>
          <tr><th>Options HT</th><td>${formatCurrency(estimate.options_ht, estimate.currency)}</td></tr>
          <tr><th>Livraison HT</th><td>${formatCurrency(estimate.delivery_ht, estimate.currency)}</td></tr>
          <tr><th>Remise</th><td>${Math.round(estimate.discount_rate * 100)}%</td></tr>
        </tbody>
      </table>
      <div class="totals">
        <p>Total HT: <strong>${totals.ht}</strong></p>
        <p>TVA: <strong>${totals.tva}</strong></p>
        <p>Total TTC: <strong>${totals.ttc}</strong></p>
      </div>
      <p>Estimation non contractuelle.</p>
    </body>
  </html>
  `;
};

export const renderEstimatePdf = async (payload: PdfPayload) => {
  const html = renderHtml(payload);

  const executablePath =
    process.env.CHROME_EXECUTABLE_PATH ||
    (await chromium.executablePath());

  if (!executablePath) {
    throw new Error(
      "Missing Chrome executable. Set CHROME_EXECUTABLE_PATH or provide a compatible Chromium binary.",
    );
  }

  const browser = await puppeteer.launch({
    args: chromium.args,
    executablePath,
    headless: chromium.headless,
    defaultViewport: chromium.defaultViewport,
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  await browser.close();

  return pdf;
};

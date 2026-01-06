import type { OutputEstimate } from "@/lib/pricing/engine";

export type LeadInfo = {
  company_name: string;
  contact_name: string;
  email: string;
};

export type EstimateEmailPayload = {
  lead: LeadInfo;
  estimate: OutputEstimate;
  estimateId: string;
  pdfUrl: string;
};

const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

const formatOptions = (options?: OutputEstimate["options"]) => {
  if (!options) return "Aucune";
  const active = Object.entries(options)
    .filter(([, enabled]) => enabled)
    .map(([key]) => key.replace(/_/g, " "));
  return active.length ? active.join(", ") : "Aucune";
};

export const buildEstimateEmail = ({
  lead,
  estimate,
  estimateId,
  pdfUrl,
}: EstimateEmailPayload) => {
  const totals = {
    ht: formatCurrency(estimate.total_ht, estimate.currency),
    tva: formatCurrency(estimate.tva_amount, estimate.currency),
    ttc: formatCurrency(estimate.total_ttc, estimate.currency),
  };

  const subject = `Votre estimation ${estimateId}`;
  const text = `Bonjour ${lead.contact_name},\n\n`;
  const textBody = [
    text,
    `Societe: ${lead.company_name}`,
    `Quantite: ${estimate.quantity}`,
    `Produit: ${estimate.product_type}`,
    `Standing: ${estimate.standing}`,
    `Livraison: ${estimate.delivery_type}`,
    `Options: ${formatOptions(estimate.options)}`,
    `Total HT: ${totals.ht}`,
    `TVA: ${totals.tva}`,
    `Total TTC: ${totals.ttc}`,
    "Estimation non contractuelle.",
    `PDF: ${pdfUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; color: #111;">
      <h2>Votre estimation</h2>
      <p>Bonjour ${lead.contact_name},</p>
      <p>Voici le recapitulatif de votre estimation.</p>
      <table style="border-collapse: collapse; width: 100%;">
        <tbody>
          <tr><td style="padding: 6px 0;">Societe</td><td>${lead.company_name}</td></tr>
          <tr><td style="padding: 6px 0;">Quantite</td><td>${estimate.quantity}</td></tr>
          <tr><td style="padding: 6px 0;">Produit</td><td>${estimate.product_type}</td></tr>
          <tr><td style="padding: 6px 0;">Standing</td><td>${estimate.standing}</td></tr>
          <tr><td style="padding: 6px 0;">Livraison</td><td>${estimate.delivery_type}</td></tr>
          <tr><td style="padding: 6px 0;">Options</td><td>${formatOptions(estimate.options)}</td></tr>
        </tbody>
      </table>
      <hr style="margin: 16px 0;" />
      <p>Total HT: <strong>${totals.ht}</strong></p>
      <p>TVA: <strong>${totals.tva}</strong></p>
      <p>Total TTC: <strong>${totals.ttc}</strong></p>
      <p>Estimation non contractuelle.</p>
      <p><a href="${pdfUrl}">Telecharger le PDF</a></p>
    </div>
  `;

  return { subject, html, text: textBody };
};

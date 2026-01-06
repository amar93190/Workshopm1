import {
  BASE_PRICES_HT,
  DEFAULT_CURRENCY,
  DELIVERY_PRICING_HT,
  OPTIONS_PRICING_HT,
  TVA_RATE,
  type DeliveryType,
  type ProductType,
  type Standing,
  VOLUME_DISCOUNTS,
} from "@/lib/pricing/config";

export type InputEstimate = {
  quantity: number;
  product_type: ProductType;
  standing: Standing;
  delivery_type: DeliveryType;
  options?: Partial<Record<keyof typeof OPTIONS_PRICING_HT, boolean>>;
};

export type OutputEstimate = InputEstimate & {
  unit_price_ht: number;
  options_ht: number;
  delivery_ht: number;
  discount_rate: number;
  total_ht: number;
  tva_amount: number;
  total_ttc: number;
  currency: typeof DEFAULT_CURRENCY;
};

const getDiscountRate = (quantity: number) => {
  const bracket = VOLUME_DISCOUNTS.find(
    (discount) => quantity >= discount.min && quantity <= discount.max,
  );
  return bracket?.rate ?? 0;
};

const computeDelivery = (quantity: number, deliveryType: DeliveryType) => {
  if (deliveryType === "individuelle") {
    return 8 * quantity;
  }
  const tiers = DELIVERY_PRICING_HT.groupee;
  const tier = tiers.find((entry) => quantity >= entry.min && quantity <= entry.max);
  return tier?.amount ?? 0;
};

const computeOptions = (
  quantity: number,
  options?: Partial<Record<keyof typeof OPTIONS_PRICING_HT, boolean>>,
) => {
  if (!options) return 0;
  const perUnit = Object.entries(options).reduce((total, [key, enabled]) => {
    if (!enabled) return total;
    const optionKey = key as keyof typeof OPTIONS_PRICING_HT;
    return total + OPTIONS_PRICING_HT[optionKey];
  }, 0);
  return perUnit * quantity;
};

export const computeEstimate = (input: InputEstimate): OutputEstimate => {
  const unitPrice = BASE_PRICES_HT[input.product_type][input.standing];
  const productTotal = unitPrice * input.quantity;
  const optionsTotal = computeOptions(input.quantity, input.options);
  const discountRate = getDiscountRate(input.quantity);
  const discountedProduct = (productTotal + optionsTotal) * (1 - discountRate);
  const deliveryTotal = computeDelivery(input.quantity, input.delivery_type);
  const totalHt = discountedProduct + deliveryTotal;
  const tvaAmount = totalHt * TVA_RATE;

  return {
    ...input,
    unit_price_ht: unitPrice,
    options_ht: optionsTotal,
    delivery_ht: deliveryTotal,
    discount_rate: discountRate,
    total_ht: totalHt,
    tva_amount: tvaAmount,
    total_ttc: totalHt + tvaAmount,
    currency: DEFAULT_CURRENCY,
  };
};

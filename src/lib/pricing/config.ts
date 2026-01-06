export const PRODUCT_TYPES = ["vin", "champagne", "sans_alcool"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const STANDINGS = ["decouverte", "signature", "prestige"] as const;
export type Standing = (typeof STANDINGS)[number];

export const DELIVERY_TYPES = ["groupee", "individuelle"] as const;
export type DeliveryType = (typeof DELIVERY_TYPES)[number];

export const BASE_PRICES_HT: Record<ProductType, Record<Standing, number>> = {
  vin: {
    decouverte: 35,
    signature: 55,
    prestige: 85,
  },
  champagne: {
    decouverte: 55,
    signature: 85,
    prestige: 130,
  },
  sans_alcool: {
    decouverte: 25,
    signature: 40,
    prestige: 65,
  },
};

export const VOLUME_DISCOUNTS = [
  { min: 1, max: 9, rate: 0 },
  { min: 10, max: 24, rate: 0.05 },
  { min: 25, max: 49, rate: 0.08 },
  { min: 50, max: 99, rate: 0.12 },
  { min: 100, max: Infinity, rate: 0.15 },
] as const;

export const DELIVERY_PRICING_HT = {
  groupee: [
    { min: 1, max: 24, amount: 35 },
    { min: 25, max: 99, amount: 70 },
    { min: 100, max: Infinity, amount: 120 },
  ],
  individuelle: "per_unit",
} as const;

export const OPTIONS_PRICING_HT = {
  personnalisation: 4,
  carte: 1,
  message: 0.5,
  packaging_premium: 3,
} as const;

export const TVA_RATE = 0.2;

export const DEFAULT_CURRENCY = "EUR" as const;

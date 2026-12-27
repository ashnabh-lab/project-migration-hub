import type { Lang } from "./format";

export type Kind = "income" | "expense";
type Item = { id: string; en: string; hi: string; icon: string };

export const EXPENSE_CATEGORIES: Item[] = [
  { id: "food", en: "Food & groceries", hi: "खाना और राशन", icon: "🍚" },
  { id: "rent", en: "Rent & home", hi: "किराया और घर", icon: "🏠" },
  { id: "bills", en: "Bills & recharge", hi: "बिल और रिचार्ज", icon: "💡" },
  { id: "transport", en: "Travel & fuel", hi: "सफ़र और ईंधन", icon: "🛵" },
  { id: "education", en: "School & fees", hi: "स्कूल और फ़ीस", icon: "🎒" },
  { id: "health", en: "Health", hi: "सेहत", icon: "💊" },
  { id: "emi", en: "Loan EMI", hi: "लोन की किस्त", icon: "🏦" },
  { id: "insurance", en: "Insurance", hi: "बीमा", icon: "🛡️" },
  { id: "shopping", en: "Shopping", hi: "खरीदारी", icon: "🛍️" },
  { id: "festival", en: "Festivals & family", hi: "त्योहार और परिवार", icon: "🪔" },
  { id: "other", en: "Other", hi: "अन्य", icon: "📦" },
];

export const INCOME_CATEGORIES: Item[] = [
  { id: "salary", en: "Salary", hi: "वेतन", icon: "💼" },
  { id: "business", en: "Business / shop", hi: "व्यापार / दुकान", icon: "🏪" },
  { id: "farming", en: "Farming", hi: "खेती", icon: "🌾" },
  { id: "rent_income", en: "Rent received", hi: "किराये की आय", icon: "🔑" },
  { id: "interest", en: "Interest", hi: "ब्याज", icon: "📈" },
  { id: "other_income", en: "Other", hi: "अन्य", icon: "➕" },
];

/** Browser storage key for the payment choice last used on this device. */
export const LAST_PAYMENT_MODE = "pfm:lastMode";

export const PAYMENT_MODES: Item[] = [
  { id: "cash", en: "Cash", hi: "नकद", icon: "💵" },
  { id: "upi", en: "UPI", hi: "UPI", icon: "📱" },
  { id: "card", en: "Card", hi: "कार्ड", icon: "💳" },
  { id: "bank", en: "Bank transfer", hi: "बैंक ट्रांसफ़र", icon: "🏦" },
];

export function categoriesFor(kind: Kind): Item[] {
  return kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function categoryLabel(id: string, lang: Lang): string {
  const item = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find((c) => c.id === id);
  return item ? item[lang] : id;
}

export function categoryIcon(id: string): string {
  return [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find((c) => c.id === id)?.icon ?? "📦";
}

export function modeLabel(id: string, lang: Lang): string {
  return PAYMENT_MODES.find((c) => c.id === id)?.[lang] ?? id;
}

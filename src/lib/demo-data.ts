export const DEMO_SECTIONS = ["home", "money", "goals", "bills", "investments", "profile"] as const;
export type DemoSection = (typeof DEMO_SECTIONS)[number];
export function demoSection(value: string): DemoSection {
  return DEMO_SECTIONS.find((s) => s === value) ?? "home";
}
export const SAMPLE_MONTHS = [
  { month: "Jul", income: 56000, spending: 34500 },
  { month: "Aug", income: 56000, spending: 38000 },
  { month: "Sep", income: 58000, spending: 36200 },
  { month: "Oct", income: 58000, spending: 41000 },
  { month: "Nov", income: 60000, spending: 36500 },
  { month: "Dec", income: 60000, spending: 32450 },
];
export const SAMPLE_EXPENSES = [
  {
    id: 1,
    name: "Weekly groceries",
    hi: "साप्ताहिक राशन",
    icon: "🥕",
    amount: 1850,
    category: "food",
    date: "27 Dec",
  },
  {
    id: 2,
    name: "School bus",
    hi: "स्कूल बस",
    icon: "🚌",
    amount: 2200,
    category: "transport",
    date: "26 Dec",
  },
  {
    id: 3,
    name: "Electricity",
    hi: "बिजली",
    icon: "💡",
    amount: 1450,
    category: "bills",
    date: "25 Dec",
  },
  {
    id: 4,
    name: "Family medicines",
    hi: "परिवार की दवाइयाँ",
    icon: "💊",
    amount: 680,
    category: "health",
    date: "24 Dec",
  },
  {
    id: 5,
    name: "Vegetable market",
    hi: "सब्ज़ी मंडी",
    icon: "🥬",
    amount: 420,
    category: "food",
    date: "23 Dec",
  },
];
export const SAMPLE_GOALS = [
  {
    name: "Next year's school fees",
    hi: "अगले साल की स्कूल फीस",
    icon: "🎒",
    target: 60000,
    saved: 36000,
    monthly: 2000,
  },
  {
    name: "Festival fund",
    hi: "त्योहार की तैयारी",
    icon: "🪔",
    target: 24000,
    saved: 15000,
    monthly: 750,
  },
  {
    name: "Family wedding",
    hi: "परिवार की शादी",
    icon: "🌸",
    target: 150000,
    saved: 45000,
    monthly: 4375,
  },
  {
    name: "Emergency cushion",
    hi: "आपातकालीन बचत",
    icon: "🛟",
    target: 180000,
    saved: 90000,
    monthly: 2500,
  },
];
export const SAMPLE_BILLS = [
  {
    id: 1,
    name: "Electricity",
    hi: "बिजली",
    icon: "💡",
    amount: 1450,
    due: "Today · 27 Dec",
    dueHi: "आज · 27 दिसंबर",
  },
  {
    id: 2,
    name: "School fees",
    hi: "स्कूल फीस",
    icon: "🎒",
    amount: 3500,
    due: "Tomorrow · 28 Dec",
    dueHi: "कल · 28 दिसंबर",
  },
  {
    id: 3,
    name: "Home loan EMI",
    hi: "होम लोन किस्त",
    icon: "🏡",
    amount: 8500,
    due: "In 7 days · 3 Jan",
    dueHi: "7 दिन बाद · 3 जनवरी",
  },
  {
    id: 4,
    name: "Insurance premium",
    hi: "बीमा प्रीमियम",
    icon: "🛡️",
    amount: 2400,
    due: "8 Jan",
    dueHi: "8 जनवरी",
  },
];
export const LOCAL_PLANS = [
  { name: "School fees", hi: "स्कूल फीस", icon: "🎒" },
  { name: "Festival fund", hi: "त्योहार", icon: "🪔" },
  { name: "Wedding", hi: "शादी", icon: "🌸" },
  { name: "Gold savings", hi: "सोने के लिए बचत", icon: "✨" },
  { name: "Post office savings", hi: "डाकघर बचत", icon: "📮" },
  { name: "Chit-fund contribution", hi: "चिट फंड योगदान", icon: "🤝" },
];

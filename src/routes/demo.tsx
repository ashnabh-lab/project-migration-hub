import { createFileRoute, Link } from "@tanstack/react-router";
import { Workspace } from "@/components/app/Workspace";
import { DemoPanels } from "@/components/app/DemoPanels";
import { demoSection, DEMO_SECTIONS } from "@/lib/demo-data";
import { useLang } from "@/lib/i18n";
import { metadata } from "@/components/app/page-metadata";
export const Route = createFileRoute("/demo")({
  validateSearch: (s: Record<string, unknown>): { page?: string } =>
    typeof s["page"] === "string" ? { page: s["page"] } : {},
  head: () =>
    metadata(
      "Try the demo",
      "Explore tribemoney with clearly labelled fictional household data. No sign-in needed.",
    ),
  component: Demo,
});
function Demo() {
  const { page } = Route.useSearch();
  const section = demoSection(page ?? "home");
  const { lang } = useLang();
  const labels =
    lang === "hi"
      ? ["एक नज़र", "रुझान", "लक्ष्य", "बिल", "पोर्टफोलियो", "गोपनीयता"]
      : ["Overview", "Trends", "Goals", "Bills", "Portfolio", "Privacy"];
  return (
    <Workspace
      title={
        lang === "hi" ? "अपने परिवार का कल सोचें" : "A little today. More possibilities tomorrow."
      }
      subtitle={
        lang === "hi"
          ? "काल्पनिक डेटा वाला डेमो। कुछ भी सेव नहीं होता, कोई रिमाइंडर नहीं भेजा जाता।"
          : "A fictional household demo. Changes reset when you leave; no records or reminders are sent."
      }
      publicPage
    >
      <nav aria-label="Demo pages" className="mb-6 flex flex-wrap gap-2">
        {DEMO_SECTIONS.map((s, i) => (
          <Link
            className={`demo-tab ${section === s ? "selected" : ""}`}
            to="/demo"
            search={{ page: s }}
            key={s}
          >
            {labels[i]}
          </Link>
        ))}
      </nav>
      <DemoPanels key={section} section={section} interactive />
    </Workspace>
  );
}

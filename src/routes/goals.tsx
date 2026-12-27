import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/goals")({
  head: () => ({
    meta: [
      { title: "Goals — Personal Fin Manager" },
      { name: "description", content: "Goals page of Personal Fin Manager, a family savings app." },
      { property: "og:title", content: "Goals — Personal Fin Manager" },
      { property: "og:description", content: "Goals page of Personal Fin Manager, a family savings app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

// Not built yet: this page is a holding screen until the app shell is finished.
function Page() {
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-bold">Goals</h1>
      <p className="mt-2 text-muted-foreground">This page is not ready yet.</p>
    </main>
  );
}

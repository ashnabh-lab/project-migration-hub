import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: "Verify — Personal Fin Manager" },
      { name: "description", content: "Verify page of Personal Fin Manager, a family savings app." },
      { property: "og:title", content: "Verify — Personal Fin Manager" },
      { property: "og:description", content: "Verify page of Personal Fin Manager, a family savings app." },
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
      <h1 className="text-2xl font-bold">Verify</h1>
      <p className="mt-2 text-muted-foreground">This page is not ready yet.</p>
    </main>
  );
}

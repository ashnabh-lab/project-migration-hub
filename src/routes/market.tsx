import { createFileRoute, notFound } from "@tanstack/react-router";
export const Route = createFileRoute("/market")({
  beforeLoad: () => {
    throw notFound();
  },
  head: () => ({
    meta: [{ title: "Page unavailable — tribemoney" }, { name: "robots", content: "noindex" }],
  }),
});

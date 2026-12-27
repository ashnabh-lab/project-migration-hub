export function metadata(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — Personal Fin Manager` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Personal Fin Manager` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

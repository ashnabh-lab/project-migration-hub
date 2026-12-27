export function metadata(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — tribemoney` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — tribemoney` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

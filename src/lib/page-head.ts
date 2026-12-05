interface PageHead {
  meta: Array<{ title: string } | { name: string; content: string } | { property: string; content: string }>;
}
export function pageHead(title: string, description: string): PageHead {
  return {
    meta: [
      { title: `${title} | Patchline` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Patchline` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

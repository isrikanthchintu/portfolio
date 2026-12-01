import { LineItemsDemo } from "./LineItemsDemo";

const previewSlugs = ["automated-accounting"];

export function hasPreview(slug: string): boolean {
  return previewSlugs.includes(slug);
}

export function ProjectPreview({ slug }: { slug: string }) {
  if (slug === "automated-accounting") return <LineItemsDemo />;
  return null;
}

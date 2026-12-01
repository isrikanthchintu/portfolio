export function SkillBadge({ label }: { label: string }) {
  return (
    <li className="rounded border border-rule bg-surface px-2.5 py-1 text-sm leading-6 text-ink transition-[transform,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-accent hover:text-accent">
      {label}
    </li>
  );
}

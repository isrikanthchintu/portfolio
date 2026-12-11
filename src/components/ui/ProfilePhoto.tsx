import Image from "next/image";
import { personal } from "@/data/portfolio";
import { cn } from "@/lib/utils";

interface ProfilePhotoProps {
  variant: "avatar" | "portrait";
  priority?: boolean;
  className?: string;
}

const initials = personal.name
  .split(/\s+/)
  .map((part) => part[0])
  .slice(0, 2)
  .join("")
  .toUpperCase();

export function ProfilePhoto({ variant, priority = false, className }: ProfilePhotoProps) {
  const photo = personal.photo;
  const isAvatar = variant === "avatar";

  const frame = isAvatar
    ? "size-20 rounded-full sm:size-24"
    : "aspect-square w-full rounded-inset";

  const content = photo ? (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      priority={priority}
      sizes={isAvatar ? "96px" : "288px"}
      className="size-full object-cover object-top transition-transform duration-700 ease-out group-hover/photo:scale-105"
    />
  ) : (
    <span
      role="img"
      aria-label={personal.name}
      className="flex size-full items-center justify-center bg-accent-soft font-display font-semibold tracking-tight text-accent"
    >
      <span aria-hidden="true" className={isAvatar ? "text-2xl" : "text-7xl"}>
        {initials}
      </span>
    </span>
  );

  return (
    <div className={cn("group/photo relative", isAvatar ? "w-fit" : "w-full", className)}>
      {isAvatar ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-0 -z-10 translate-x-3 translate-y-3 rounded-inset border-2 border-accent/60",
            "transition-transform duration-300 ease-out group-hover/photo:translate-x-4 group-hover/photo:translate-y-4",
          )}
        />
      )}
      <div
        className={cn(
          "overflow-hidden border border-rule bg-surface shadow-raised ring-4 ring-paper",
          "transition-[transform,box-shadow] duration-300 ease-out group-hover/photo:-translate-y-1 group-hover/photo:shadow-overlay",
          frame,
        )}
      >
        {content}
      </div>
    </div>
  );
}

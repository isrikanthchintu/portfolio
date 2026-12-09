export type ToastTone = "success" | "error";

export interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  message: string;
}

export interface ToastOptions {
  tone: ToastTone;
  title: string;
  message: string;
}

const MAX_VISIBLE_TOASTS = 3;
const NO_TOASTS: ToastItem[] = [];

let toasts: ToastItem[] = NO_TOASTS;
let nextId = 1;
const listeners = new Set<() => void>();

function publish(next: ToastItem[]): void {
  toasts = next;
  listeners.forEach((listener) => listener());
}

export function subscribeToToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToasts(): ToastItem[] {
  return toasts;
}

export function getServerToasts(): ToastItem[] {
  return NO_TOASTS;
}

export function showToast({ tone, title, message }: ToastOptions): number {
  const id = nextId++;
  const withoutDuplicate = toasts.filter((toast) => toast.tone !== tone || toast.message !== message);
  publish([...withoutDuplicate, { id, tone, title, message }].slice(-MAX_VISIBLE_TOASTS));
  return id;
}

export function dismissToast(id: number): void {
  if (!toasts.some((toast) => toast.id === id)) return;
  publish(toasts.filter((toast) => toast.id !== id));
}

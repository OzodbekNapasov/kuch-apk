/** Klaviatura hodisasining kerakli qismi (sof funksiya uchun). */
export interface SpaceKeyInfo {
  key: string;
  repeat: boolean;
  /** Fokus yozuv maydonida (input, textarea, contenteditable) */
  editable: boolean;
  /** Oyna (Modal / ConfirmDialog) ochiq */
  dialogOpen: boolean;
}

/**
 * Mashg'ulot ekranida Probel: "confirm" — set tugadi; "swallow" — brauzer odatini to'xtatish (sahifa aylanishi,
 * fokusdagi "+" tugmasining qayta bosilishi), lekin hech narsa qilmaslik; "pass" — brauzerning o'ziga qoldirish.
 */
export function spaceAction(k: SpaceKeyInfo): "confirm" | "swallow" | "pass" {
  if (k.key !== " " || k.editable || k.dialogOpen) return "pass";
  return k.repeat ? "swallow" : "confirm";
}

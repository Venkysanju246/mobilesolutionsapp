// src/utils/validators.ts
export function required(value: string, label: string) {
  if (!value || !value.trim()) return `${label} is required`;
  return null;
}

export function minLen(value: string, label: string, len: number) {
  if (value.trim().length < len) return `${label} must be at least ${len} characters`;
  return null;
}

export function isPhone(value: string) {
  // Allows 10–15 digits; tweak to your rules
  return /^\d{10,15}$/.test(value);
}

export function phone(value: string, label = "Mobile number") {
  if (!value || !value.trim()) return `${label} is required`;
  if (!isPhone(value)) return `${label} must be 10–15 digits`;
  return null;
}

export function email(value: string, label = "Email") {
  if (!value || !value.trim()) return null; // optional in your app; change if required
  // very light email check
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  return ok ? null : `${label} is not valid`;
}

export function passwordsMatch(pw: string, confirm: string) {
  return pw === confirm ? null : "Passwords do not match";
}

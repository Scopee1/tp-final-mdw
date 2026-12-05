export const ROLES = {
  user: "user",
  admin: "admin",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

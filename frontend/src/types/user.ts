import type { UserRole } from "./auth";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role?: UserRole | null;
  createdAt: string | Date;
}

export interface UserSession {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: string | Date;
  expiresAt: string | Date;
}

export interface AdminUserListParams {
  page: number;
  limit: number;
  search?: string;
}

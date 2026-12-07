import type { ReactNode } from "react";
import { Link } from "react-router";
import { Brand } from "./Brand";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export const AuthCard = ({ title, subtitle, children, footer }: AuthCardProps) => (
  <div className="flex min-h-screen items-center justify-center px-4 py-10">
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Link to="/" className="text-center text-2xl">
        <Brand />
      </Link>
      <div className="flex flex-col gap-6 card">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
      </div>
      <p className="text-center text-sm text-slate-500">{footer}</p>
    </div>
  </div>
);

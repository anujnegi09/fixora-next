"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { useAuthModal } from "@/components/auth/auth-modal";

type AuthTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  children: ReactNode;
  next?: string;
};

export function AuthTrigger({ children, next = "/", ...props }: AuthTriggerProps) {
  const { openAuthModal } = useAuthModal();

  return <button {...props} onClick={() => openAuthModal(next)} type="button">{children}</button>;
}

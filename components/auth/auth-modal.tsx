"use client";

import { createContext, startTransition, type ReactNode, useContext, useEffect, useState } from "react";

import { AuthForm } from "@/components/forms/auth-form";

type AuthModalContextValue = {
  openAuthModal: (next?: string) => void;
};

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

function safeNextPath(next: string | null | undefined): string {
  return next?.startsWith("/") ? next : "/";
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);

  if (!context) {
    throw new Error("useAuthModal must be used inside AuthModalProvider");
  }

  return context;
}

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [next, setNext] = useState("/");

  function openAuthModal(nextPath = "/") {
    setNext(safeNextPath(nextPath));
    setIsOpen(true);
  }

  function closeAuthModal() {
    setIsOpen(false);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("auth") === "login") {
      startTransition(() => openAuthModal(params.get("next") ?? undefined));
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAuthModal();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <AuthModalContext.Provider value={{ openAuthModal }}>
      {children}
      {isOpen ? (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-[#173f34]/55 px-4 py-6 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeAuthModal(); }}>
          <section aria-labelledby="auth-modal-title" aria-modal="true" className="relative max-h-[calc(100vh-3rem)] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8" role="dialog">
            <button aria-label="Close authentication dialog" className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full text-2xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-950" onClick={closeAuthModal} type="button">×</button>
            <div className="mb-8 pr-10">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#0f766e]">Fixora Dehradun</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950" id="auth-modal-title">Welcome to Fixora</h1>
              <p className="mt-2 text-sm leading-6 text-slate-600">Find trusted local services or start offering your own.</p>
            </div>
            <AuthForm next={next} />
          </section>
        </div>
      ) : null}
    </AuthModalContext.Provider>
  );
}

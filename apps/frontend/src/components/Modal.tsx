"use client";

import { useEffect, useId, useRef } from "react";

type TModal = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
};

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: TModal) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-sm border border-border-strong bg-surface text-foreground backdrop:bg-black/70"
    >
      <header className="flex flex-col gap-1 border-b border-border p-4">
        <h2 id={titleId} className="font-display text-h1 font-bold text-gold">
          {title}
        </h2>
        {subtitle && <p className="text-body">{subtitle}</p>}
      </header>
      {children}
    </dialog>
  );
}

export function ModalBody({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-4 p-4">{children}</div>;
}

export function ModalFooter({ children }: { children: React.ReactNode }) {
  return (
    <footer className="grid grid-cols-2 gap-3 border-t border-border p-4">
      {children}
    </footer>
  );
}

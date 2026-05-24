import type { ReactNode } from "react";

type LegalPageProps = {
  title: string;
  children: ReactNode;
};

export function LegalPage({ title, children }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">{title}</h1>
      <div className="prose prose-invert mt-8 max-w-none space-y-4 text-zinc-300">{children}</div>
    </div>
  );
}

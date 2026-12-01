'use client';

import { redirect } from "next/navigation";
import { useAuthStore } from "@/components/stores/auth";

export default function Home() {
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);

  if (status === 'loading') {
    return (
      <div className="page-loading">
        <div className="brand-mark-lg">m</div>
        <p>A carregar o Mybook...</p>
      </div>
    );
  }

  if (!user || status !== 'authenticated') {
    redirect('/login');
  }

  redirect('/feed');
}

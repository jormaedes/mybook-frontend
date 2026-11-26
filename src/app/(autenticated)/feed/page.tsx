'use client';

import { redirect } from "next/navigation"
import { useAuthStore } from "@/components/stores/auth";

export default function FeedPage() {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);

  if (status === 'loading')
    return <p>Carregando...</p>;

  if (status === 'unauthenticated' || !user)
    redirect('/login');

  return (
    <div>
      {user.avatarUrl && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={user.avatarUrl}
          alt={user.username}
          width={64}
          height={64}
          style={{ borderRadius: '50%' }}
        />
      )}
      <p>{user.username} ({user.email}) Autenticado</p>
      {user.isGuest && (
        <p style={{ color: '#666', fontSize: '0.9rem' }}>
          Conta de demonstração (Convidado) - Não é permitido alterar o username nem a palavra-passe.
        </p>
      )}
      {user.githubId && <small>Conta autenticada com GitHub</small>}
      <div style={{ marginTop: '1rem' }}>
        <button type="button" onClick={() => logout()}>
          Terminar sessão
        </button>
      </div>
    </div>
  );
}
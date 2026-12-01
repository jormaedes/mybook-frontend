'use client';

import { redirect } from "next/navigation"
import { useAuthStore } from "@/components/stores/auth";
import { useEffect, useState } from 'react';
import type { FeedPost } from '@/types/types';
import { createPost, getPostsFeed } from '@/lib/api';
import PostList from '@/components/posts/PostList';
import UserSearch from '@/components/users/UserSearch';
import Link from 'next/link';


export default function FeedPage() {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (status !== 'authenticated' || !user)
      return;

    let active = true;

    async function loadFeed() {
      try {
        const data = await getPostsFeed();
        if (active)
          setPosts(data.posts);
      } catch (error) {
        if (active)
          setFeedError(error instanceof Error ? error.message : 'Erro ao carregar o feed');
      }
    }

    void loadFeed();

    return () => {
      active = false;
    };
  }, [status, user]);

  async function handlePublish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim() && images.length === 0) return;

    setPublishing(true);
    setFeedError(null);
    try {
      const data = await createPost(content, images);
      setPosts((current) => current ? [data.post, ...current] : [data.post]);
      setContent('');
      setImages([]);
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : 'Erro ao publicar');
    } finally {
      setPublishing(false);
    }
  }

  if (status === 'loading')
    return <p>Carregando...</p>;

  if (status === 'unauthenticated' || !user)
    redirect('/login');

  return (
    <div>
      <nav>
        <Link href="/feed">Feed</Link>{' | '}
        <Link href="/profile">Meu perfil</Link>
      </nav>

      <UserSearch />

      <section aria-label="Criar publicação">
        <h2>Nova publicação</h2>
        <form onSubmit={handlePublish}>
          <label htmlFor="post-content">Texto da publicação</label>
          <textarea
            id="post-content"
            value={content}
            maxLength={2000}
            onChange={(event) => setContent(event.target.value)}
            placeholder="O que está a pensar?"
          />
          <label htmlFor="post-images">Imagens</label>
          <input
            id="post-images"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(event) => setImages(Array.from(event.target.files ?? []).slice(0, 4))}
          />
          <button type="submit" disabled={publishing || (!content.trim() && images.length === 0)}>
            {publishing ? 'A publicar...' : 'Publicar'}
          </button>
        </form>
      </section>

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
      {feedError && <p role="alert">{feedError}</p>}
      {posts === null ? <p>Carregando publicações...</p> : <PostList posts={posts} />}
    </div>
  );
}
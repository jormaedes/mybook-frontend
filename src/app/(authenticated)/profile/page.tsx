'use client';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import { getUserPosts } from '@/lib/api';
import type { FeedPost } from '@/types/types';

export default function ProfilePage() {
	const user = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
	const logout = useAuthStore((state) => state.logout);
	const [posts, setPosts] = useState<FeedPost[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (status !== 'authenticated' || !user) return;

		let active = true;

		async function loadPosts() {
			try {
				const data = await getUserPosts(user!.id);
				if (active) setPosts(data.posts);
			} catch (loadError) {
				if (active) {
					setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar publicações');
				}
			}
		}

		void loadPosts();
		return () => {
			active = false;
		};
	}, [status, user]);

	if (status === 'loading') return <p>Carregando...</p>;
	if (status === 'unauthenticated' || !user) redirect('/login');

	return (
		<main>
			<nav>
				<Link href="/feed">Feed</Link>
				{' | '}
				<Link href="/profile">Meu perfil</Link>
				{' | '}
				<button type="button" onClick={() => void logout()}>Terminar sessão</button>
			</nav>

			<section>
				{user.coverUrl && (
					<img src={user.coverUrl} alt="Imagem de capa" style={{ width: '100%', maxHeight: 260, objectFit: 'cover' }} />
				)}
				{user.avatarUrl && (
					<img src={user.avatarUrl} alt={user.username} width={96} height={96} style={{ borderRadius: '50%', objectFit: 'cover' }} />
				)}
				<h1>{user.username}</h1>
				<p>{user.email}</p>
				{user.bio && <p>{user.bio}</p>}
				{user.isGuest && <p>Conta de demonstração (Convidado)</p>}
				{user.githubId && <p>Conta ligada ao GitHub</p>}
			</section>

			<section aria-label="Publicações do utilizador">
				<h2>Publicações</h2>
				{error && <p role="alert">{error}</p>}
				{posts === null ? <p>Carregando publicações...</p> : <PostList posts={posts} />}
			</section>
		</main>
	);
}

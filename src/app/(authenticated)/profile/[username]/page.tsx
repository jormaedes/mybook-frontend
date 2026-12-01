'use client';

import Link from 'next/link';
import { redirect, useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import { getUserPosts, getUserProfile, searchUsers } from '@/lib/api';
import type { FeedPost, PublicUser } from '@/types/types';

function OtherProfilePageContent() {
	const params = useParams<{ username: string }>();
	const username = decodeURIComponent(params.username);
	const authenticatedUser = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
	const [profile, setProfile] = useState<PublicUser | null>(null);
	const [posts, setPosts] = useState<FeedPost[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (status !== 'authenticated') return;

		let active = true;

		async function loadProfile() {
			try {
				const search = await searchUsers(username);
				const found = search.users.find(
					(user) => user.username.toLowerCase() === username.toLowerCase()
				);

				if (!found) throw new Error('Utilizador não encontrado');

				const [profileData, postsData] = await Promise.all([
					getUserProfile(found.id),
					getUserPosts(found.id)
				]);

				if (active) {
					setProfile(profileData.user);
					setPosts(postsData.posts);
				}
			} catch (loadError) {
				if (active) {
					setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar perfil');
				}
			}
		}

		void loadProfile();
		return () => {
			active = false;
		};
	}, [status, username]);

	if (status === 'loading') return <p>Carregando...</p>;
	if (status === 'unauthenticated') redirect('/login');
	if (authenticatedUser?.username.toLowerCase() === username.toLowerCase()) redirect('/profile');

	return (
		<main>
			<nav>
				<Link href="/feed">Feed</Link>
				{' | '}
				<Link href="/profile">Meu perfil</Link>
			</nav>

			{error && <p role="alert">{error}</p>}
			{profile ? (
				<>
					<section>
						{profile.coverUrl && (
							<img src={profile.coverUrl} alt="Imagem de capa" style={{ width: '100%', maxHeight: 260, objectFit: 'cover' }} />
						)}
						{profile.avatarUrl && (
							<img src={profile.avatarUrl} alt={profile.username} width={96} height={96} style={{ borderRadius: '50%', objectFit: 'cover' }} />
						)}
						<h1>{profile.username}</h1>
						{profile.bio && <p>{profile.bio}</p>}
						<p>
							{profile._count.posts} publicações · {profile._count.followers} seguidores · {profile._count.following} seguidos
						</p>
					</section>

					<section aria-label="Publicações do utilizador">
						<h2>Publicações</h2>
						{posts === null ? <p>Carregando publicações...</p> : <PostList posts={posts} />}
					</section>
				</>
			) : !error ? <p>Carregando perfil...</p> : null}
		</main>
	);
}

export default function OtherProfilePage() {
	return (
		<Suspense fallback={<p>Carregando perfil...</p>}>
			<OtherProfilePageContent />
		</Suspense>
	);
}

'use client';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import { acceptFollowRequest, getFollowRequests, getUserPosts, rejectFollowRequest } from '@/lib/api';
import type { FeedPost, FollowRequest } from '@/types/types';

export default function ProfilePage() {
	const user = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
	const logout = useAuthStore((state) => state.logout);
	const [posts, setPosts] = useState<FeedPost[] | null>(null);
	const [requests, setRequests] = useState<FollowRequest[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [followBusyId, setFollowBusyId] = useState<number | null>(null);

	useEffect(() => {
		if (status !== 'authenticated' || !user) return;

		let active = true;

		async function loadPosts() {
			try {
				const [postsData, requestsData] = await Promise.all([
					getUserPosts(user!.id),
					getFollowRequests()
				]);
				if (active) {
					setPosts(postsData.posts);
					setRequests(requestsData.requests);
				}
			} catch (loadError) {
				if (active) {
					setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar perfil');
				}
			}
		}

		void loadPosts();
		return () => {
			active = false;
		};
	}, [status, user]);

	async function handleAcceptRequest(followerId: number) {
		setFollowBusyId(followerId);
		setError(null);
		try {
			await acceptFollowRequest(followerId);
			setRequests((current) => current.filter((request) => request.followerId !== followerId));
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : 'Erro ao aceitar pedido');
		} finally {
			setFollowBusyId(null);
		}
	}

	async function handleRejectRequest(followerId: number) {
		setFollowBusyId(followerId);
		setError(null);
		try {
			await rejectFollowRequest(followerId);
			setRequests((current) => current.filter((request) => request.followerId !== followerId));
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : 'Erro ao recusar pedido');
		} finally {
			setFollowBusyId(null);
		}
	}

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

			<section aria-label="Pedidos de seguimento recebidos">
				<h2>Pedidos de seguimento</h2>
				{user.isGuest ? (
					<p>Não é possível gerir pedidos de seguimento numa conta de demonstração.</p>
				) : (
					<>
						{error && <p role="alert">{error}</p>}
						{requests.length === 0 ? (
							<p>Não há pedidos pendentes.</p>
						) : (
							requests.map((request) => (
								<article key={request.id}>
									<Link href={`/profile/${encodeURIComponent(request.follower.username)}`}>
										{request.follower.username}
									</Link>
									<button
										type="button"
										disabled={followBusyId === request.followerId}
										onClick={() => void handleAcceptRequest(request.followerId)}
									>
										Aceitar
									</button>
									<button
										type="button"
										disabled={followBusyId === request.followerId}
										onClick={() => void handleRejectRequest(request.followerId)}
									>
										Recusar
									</button>
								</article>
							))
						)}
					</>
				)}
			</section>
		</main>
	);
}

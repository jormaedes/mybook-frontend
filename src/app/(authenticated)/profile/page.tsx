'use client';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import { acceptFollowRequest, getFollowRequests, getUserPosts, rejectFollowRequest, updateMyProfile } from '@/lib/api';
import type { FeedPost, FollowRequest } from '@/types/types';

export default function ProfilePage() {
	const user = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
	const logout = useAuthStore((state) => state.logout);
	const setUser = useAuthStore((state) => state.setUser);
	const [posts, setPosts] = useState<FeedPost[] | null>(null);
	const [requests, setRequests] = useState<FollowRequest[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [followBusyId, setFollowBusyId] = useState<number | null>(null);
	const [editingProfile, setEditingProfile] = useState(false);
	const [profileUsername, setProfileUsername] = useState(user?.username ?? '');
	const [profileEmail, setProfileEmail] = useState(user?.email ?? '');
	const [profilePassword, setProfilePassword] = useState('');
	const [avatar, setAvatar] = useState<File | undefined>();
	const [cover, setCover] = useState<File | undefined>();
	const [profileBusy, setProfileBusy] = useState(false);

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

	useEffect(() => {
		if (!user) return;
		setProfileUsername(user.username);
		setProfileEmail(user.email);
	}, [user]);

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

	async function handleProfileUpdate(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!user) return;

		setProfileBusy(true);
		setError(null);
		try {
			const data = await updateMyProfile({
				username: user.isGuest ? undefined : profileUsername,
				email: profileEmail,
				password: user.isGuest ? undefined : profilePassword || undefined,
				avatar,
				cover
			});
			setUser(data.user);
			setProfilePassword('');
			setAvatar(undefined);
			setCover(undefined);
			setEditingProfile(false);
		} catch (updateError) {
			setError(updateError instanceof Error ? updateError.message : 'Erro ao atualizar perfil');
		} finally {
			setProfileBusy(false);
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

				{!user.isGuest && (
					<button type="button" onClick={() => setEditingProfile((current) => !current)}>
						{editingProfile ? 'Cancelar edição' : 'Editar perfil'}
					</button>
				)}

				{editingProfile && !user.isGuest && (
					<form onSubmit={handleProfileUpdate}>
						<label htmlFor="profile-username">Nome de utilizador</label>
						<input id="profile-username" value={profileUsername} onChange={(event) => setProfileUsername(event.target.value)} />

						<label htmlFor="profile-email">Email</label>
						<input id="profile-email" type="email" value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} />

						<label htmlFor="profile-password">Nova palavra-passe</label>
						<input id="profile-password" type="password" value={profilePassword} onChange={(event) => setProfilePassword(event.target.value)} />

						<label htmlFor="profile-avatar">Nova imagem de perfil</label>
						<input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setAvatar(event.target.files?.[0])} />

						<label htmlFor="profile-cover">Nova imagem de capa</label>
						<input id="profile-cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setCover(event.target.files?.[0])} />

						<button type="submit" disabled={profileBusy}>
							{profileBusy ? 'A guardar...' : 'Guardar alterações'}
						</button>
					</form>
				)}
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

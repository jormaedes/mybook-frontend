'use client';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Camera, Check, Edit3, GitBranch, Mail, ShieldAlert, Users, X } from 'lucide-react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import { acceptFollowRequest, getFollowRequests, getUserPosts, rejectFollowRequest, updateMyProfile } from '@/lib/api';
import type { FeedPost, FollowRequest } from '@/types/types';
import AppShell from '@/components/layout/AppShell';
import Avatar from '@/components/ui/Avatar';

export default function ProfilePage() {
	const user = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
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
				const postsPromise = getUserPosts(user!.id);
				const requestsPromise = getFollowRequests().catch(() => ({ requests: [] as FollowRequest[] }));

				const [postsData, requestsData] = await Promise.all([postsPromise, requestsPromise]);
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

	function openEditProfileModal() {
		if (!user) return;
		setProfileUsername(user.username);
		setProfileEmail(user.email);
		setProfilePassword('');
		setAvatar(undefined);
		setCover(undefined);
		setEditingProfile(true);
	}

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
				username: user.isGuest || profileUsername === user.username ? undefined : profileUsername,
				email: profileEmail === user.email ? undefined : profileEmail,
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

	function handlePostUpdated(updated: FeedPost) {
		setPosts((current) =>
			current ? current.map((item) => (item.id === updated.id ? updated : item)) : current
		);
	}

	function handlePostDeleted(postId: number) {
		setPosts((current) => (current ? current.filter((item) => item.id !== postId) : current));
	}

	if (status === 'loading') {
		return (
			<div className="page-loading">
				<div className="brand-mark-lg">m</div>
				<p>A carregar...</p>
			</div>
		);
	}
	if (status === 'unauthenticated' || !user) redirect('/login');

	return (
		<AppShell>
			<div className="profile-page">
				<header className="profile-header-band">
					<div className="profile-header-inner">
						<div className="profile-cover-wrap">
							{user.coverUrl ? (
								<img src={user.coverUrl} alt="Imagem de capa" className="profile-cover-img" />
							) : (
								<div className="profile-cover-placeholder" />
							)}
						</div>

						<div className="profile-identity-row">
							<div className="profile-identity-left">
								<div className="profile-avatar-ring">
									<Avatar src={user.avatarUrl} name={user.username} size={140} />
								</div>
								<div className="profile-name-block">
									<h1>{user.username}</h1>
									{user.bio && <p className="profile-bio">{user.bio}</p>}
									<div className="profile-meta-chips">
										<span>{posts ? `${posts.length} publicações` : 'Perfil'}</span>
										{user.isGuest && <span className="meta-chip demo">Conta de demonstração</span>}
										{user.githubId && (
											<span className="meta-chip">
												<GitBranch size={13} /> GitHub
											</span>
										)}
									</div>
								</div>
							</div>

							<div className="profile-identity-actions">
								<button
									type="button"
									className="secondary-button"
									onClick={openEditProfileModal}
								>
									<Edit3 size={16} />
									<span>Editar perfil</span>
								</button>
							</div>
						</div>
					</div>
				</header>

				<div className="profile-body-grid">
					<aside className="profile-left-col">
						<section className="fb-card side-card">
							<h3>Apresentação</h3>
							<ul className="intro-list">
								<li>
									<Mail size={16} />
									<span>{user.email}</span>
								</li>
								{user.githubId && (
									<li>
										<GitBranch size={16} />
										<span>Conta ligada ao GitHub</span>
									</li>
								)}
								{user.isGuest && (
									<li>
										<ShieldAlert size={16} />
										<span>Sessão de demonstração</span>
									</li>
								)}
							</ul>
						</section>

						<section id="requests" className="fb-card side-card" aria-label="Pedidos de seguimento recebidos">
							<div className="side-card-head">
								<h3>
									<Users size={17} />
									<span>Pedidos de seguimento</span>
								</h3>
								{requests.length > 0 && <span className="rail-badge">{requests.length}</span>}
							</div>

							{requests.length === 0 ? (
								<p className="side-muted">Não há pedidos pendentes.</p>
							) : (
								<div className="side-requests-list">
									{requests.map((request) => (
										<article key={request.id} className="side-request-item">
											<Link
												href={`/profile/${encodeURIComponent(request.follower.username)}`}
												className="side-request-user"
											>
												<Avatar src={request.follower.avatarUrl} name={request.follower.username} size={40} />
												<div>
													<strong>{request.follower.username}</strong>
													{request.follower.bio && <span>{request.follower.bio}</span>}
												</div>
											</Link>
											<div className="side-request-actions">
												<button
													type="button"
													className="btn-primary-sm"
													disabled={followBusyId === request.followerId}
													onClick={() => void handleAcceptRequest(request.followerId)}
												>
													<Check size={14} />
													Aceitar
												</button>
												<button
													type="button"
													className="btn-secondary-sm"
													disabled={followBusyId === request.followerId}
													onClick={() => void handleRejectRequest(request.followerId)}
												>
													<X size={14} />
													Recusar
												</button>
											</div>
										</article>
									))}
								</div>
							)}
						</section>
					</aside>

					<section className="profile-right-col" aria-label="Publicações do utilizador">
						<div className="fb-card section-title-card">
							<h2>Publicações</h2>
						</div>

						{error && <p className="error-message" role="alert">{error}</p>}

						{posts === null ? (
							<div className="fb-card skeleton-card">
								<div className="skeleton-line w-36" />
								<div className="skeleton-line w-full" />
								<div className="skeleton-line w-75" />
							</div>
						) : (
							<PostList
								posts={posts}
								onPostUpdated={handlePostUpdated}
								onPostDeleted={handlePostDeleted}
								emptyMessage="Ainda não tens publicações."
							/>
						)}
					</section>
				</div>
			</div>

			{editingProfile && (
				<div
					className="modal-backdrop"
					role="dialog"
					aria-modal="true"
					aria-labelledby="edit-profile-title"
					onClick={() => setEditingProfile(false)}
				>
					<div className="fb-card modal-card" onClick={(event) => event.stopPropagation()}>
						<div className="modal-header">
							<h2 id="edit-profile-title">Editar perfil</h2>
							<button
								type="button"
								className="circle-icon-btn"
								aria-label="Fechar"
								onClick={() => setEditingProfile(false)}
							>
								<X size={18} />
							</button>
						</div>

						<form className="modal-form" onSubmit={handleProfileUpdate}>
							<div className="field-group">
								<label htmlFor="profile-username">Nome de utilizador</label>
								<input
									id="profile-username"
									value={profileUsername}
									onChange={(event) => setProfileUsername(event.target.value)}
									disabled={Boolean(user.isGuest)}
									required={!user.isGuest}
								/>
								{user.isGuest && (
									<span className="field-hint">
										Contas de convidado não podem alterar o nome de utilizador.
									</span>
								)}
							</div>

							<div className="field-group">
								<label htmlFor="profile-email">Email</label>
								<input
									id="profile-email"
									type="email"
									value={profileEmail}
									onChange={(event) => setProfileEmail(event.target.value)}
									required
								/>
							</div>

							<div className="field-group">
								<label htmlFor="profile-password">Nova palavra-passe (opcional)</label>
								<input
									id="profile-password"
									type="password"
									placeholder={
										user.isGuest
											? 'Indisponível em conta de convidado'
											: 'Deixar vazio para manter a atual'
									}
									value={profilePassword}
									onChange={(event) => setProfilePassword(event.target.value)}
									disabled={Boolean(user.isGuest)}
								/>
								{user.isGuest && (
									<span className="field-hint">
										Contas de convidado não podem alterar a palavra-passe.
									</span>
								)}
							</div>

							<div className="field-row">
								<label className="upload-box" htmlFor="profile-avatar">
									<Camera size={18} />
									<span>{avatar ? avatar.name : 'Alterar foto de perfil'}</span>
									<input
										id="profile-avatar"
										type="file"
										accept="image/jpeg,image/png,image/webp,image/gif"
										onChange={(event) => setAvatar(event.target.files?.[0])}
									/>
								</label>

								<label className="upload-box" htmlFor="profile-cover">
									<Camera size={18} />
									<span>{cover ? cover.name : 'Alterar foto de capa'}</span>
									<input
										id="profile-cover"
										type="file"
										accept="image/jpeg,image/png,image/webp,image/gif"
										onChange={(event) => setCover(event.target.files?.[0])}
									/>
								</label>
							</div>

							{error && <p className="error-message" role="alert">{error}</p>}

							<div className="modal-footer">
								<button
									type="button"
									className="secondary-button"
									onClick={() => setEditingProfile(false)}
								>
									Cancelar
								</button>
								<button type="submit" className="primary-button" disabled={profileBusy}>
									{profileBusy ? 'A guardar...' : 'Guardar alterações'}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</AppShell>
	);
}

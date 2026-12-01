'use client';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Home, ImagePlus, LogOut, Send, User, Users, X } from 'lucide-react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import AppShell from '@/components/layout/AppShell';
import Avatar from '@/components/ui/Avatar';
import {
	acceptFollowRequest,
	createPost,
	getFollowRequests,
	getPostsFeed,
	rejectFollowRequest
} from '@/lib/api';
import type { FeedPost, FollowRequest } from '@/types/types';

export default function FeedPage() {
	const user = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
	const logout = useAuthStore((state) => state.logout);

	const [posts, setPosts] = useState<FeedPost[] | null>(null);
	const [requests, setRequests] = useState<FollowRequest[]>([]);
	const [feedError, setFeedError] = useState<string | null>(null);
	const [content, setContent] = useState('');
	const [images, setImages] = useState<File[]>([]);
	const [publishing, setPublishing] = useState(false);
	const [busyFollowerId, setBusyFollowerId] = useState<number | null>(null);

	const imagePreviews = useMemo(() => {
		return images.map((file) => ({
			file,
			url: URL.createObjectURL(file)
		}));
	}, [images]);

	useEffect(() => {
		return () => {
			imagePreviews.forEach((item) => URL.revokeObjectURL(item.url));
		};
	}, [imagePreviews]);

	useEffect(() => {
		if (status !== 'authenticated' || !user) return;
		let active = true;

		async function loadFeed() {
			try {
				const feedPromise = getPostsFeed();
				const requestsPromise = user?.isGuest
					? Promise.resolve({ requests: [] as FollowRequest[] })
					: getFollowRequests().catch(() => ({ requests: [] as FollowRequest[] }));

				const [feedData, requestsData] = await Promise.all([feedPromise, requestsPromise]);
				if (active) {
					setPosts(feedData.posts);
					setRequests(requestsData.requests);
				}
			} catch (error) {
				if (active) setFeedError(error instanceof Error ? error.message : 'Erro ao carregar o feed');
			}
		}

		void loadFeed();
		return () => {
			active = false;
		};
	}, [status, user]);

	async function handlePublish(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!content.trim() && images.length === 0) return;

		setPublishing(true);
		setFeedError(null);
		try {
			const data = await createPost(content, images);
			setPosts((current) => (current ? [data.post, ...current] : [data.post]));
			setContent('');
			setImages([]);
		} catch (error) {
			setFeedError(error instanceof Error ? error.message : 'Erro ao publicar');
		} finally {
			setPublishing(false);
		}
	}

	async function handleAcceptRequest(followerId: number) {
		setBusyFollowerId(followerId);
		try {
			await acceptFollowRequest(followerId);
			setRequests((current) => current.filter((req) => req.followerId !== followerId));
		} finally {
			setBusyFollowerId(null);
		}
	}

	async function handleRejectRequest(followerId: number) {
		setBusyFollowerId(followerId);
		try {
			await rejectFollowRequest(followerId);
			setRequests((current) => current.filter((req) => req.followerId !== followerId));
		} finally {
			setBusyFollowerId(null);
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
			<div className="feed-layout">
				<aside className="feed-left" aria-label="Atalhos">
					<nav className="left-rail-nav">
						<Link href="/profile" className="rail-item">
							<Avatar src={user.avatarUrl} name={user.username} size={36} />
							<span>{user.username}</span>
						</Link>
						<Link href="/feed" className="rail-item active">
							<span className="rail-icon"><Home size={20} /></span>
							<span>Feed</span>
						</Link>
						<Link href="/profile" className="rail-item">
							<span className="rail-icon"><User size={20} /></span>
							<span>Meu perfil</span>
						</Link>
						{!user.isGuest && (
							<Link href="/profile#requests" className="rail-item">
								<span className="rail-icon"><Users size={20} /></span>
								<span>Pedidos de seguimento</span>
								{requests.length > 0 && <span className="rail-badge">{requests.length}</span>}
							</Link>
						)}
					</nav>

					<div className="rail-divider" />

					<button type="button" className="rail-item rail-logout" onClick={() => void logout()}>
						<span className="rail-icon"><LogOut size={19} /></span>
						<span>Terminar sessão</span>
					</button>

					<p className="rail-footer">Mybook · Odinbook</p>
				</aside>

				<div className="feed-center">
					<section className="fb-card composer" aria-label="Criar publicação">
						<form className="composer-form" onSubmit={handlePublish}>
							<div className="composer-top">
								<Link href="/profile">
									<Avatar src={user.avatarUrl} name={user.username} size={40} />
								</Link>
								<textarea
									value={content}
									maxLength={2000}
									rows={2}
									onChange={(event) => setContent(event.target.value)}
									placeholder={`Em que estás a pensar, ${user.username}?`}
								/>
							</div>

							{imagePreviews.length > 0 && (
								<div className="composer-previews">
									{imagePreviews.map((preview, index) => (
										<div key={preview.url} className="composer-preview-item">
											<img src={preview.url} alt={`Pré-visualização ${index + 1}`} />
											<button
												type="button"
												className="preview-remove-btn"
												aria-label="Remover imagem"
												onClick={() =>
													setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))
												}
											>
												<X size={14} />
											</button>
										</div>
									))}
								</div>
							)}

							<div className="composer-actions">
								<label className="composer-file-btn">
									<ImagePlus size={20} className="photo-icon" />
									<span>Foto</span>
									<input
										type="file"
										accept="image/jpeg,image/png,image/webp,image/gif"
										multiple
										onChange={(event) => {
											const files = Array.from(event.target.files ?? []);
											setImages((current) => [...current, ...files].slice(0, 4));
											event.target.value = '';
										}}
									/>
								</label>

								<button
									className="primary-button"
									type="submit"
									disabled={publishing || (!content.trim() && images.length === 0)}
								>
									<Send size={15} />
									<span>{publishing ? 'A publicar...' : 'Publicar'}</span>
								</button>
							</div>
						</form>
					</section>

					{feedError && <p className="error-message" role="alert">{feedError}</p>}

					{posts === null ? (
						<div className="feed-skeletons" aria-busy="true" aria-label="A carregar publicações">
							{[0, 1].map((item) => (
								<div key={item} className="fb-card skeleton-card">
									<div className="skeleton-head">
										<div className="skeleton-circle" />
										<div className="skeleton-lines">
											<div className="skeleton-line w-36" />
											<div className="skeleton-line w-24" />
										</div>
									</div>
									<div className="skeleton-line w-full" />
									<div className="skeleton-line w-75" />
								</div>
							))}
						</div>
					) : (
						<PostList
							posts={posts}
							onPostUpdated={handlePostUpdated}
							onPostDeleted={handlePostDeleted}
							emptyMessage="Ainda não há publicações no teu feed. Pesquisa utilizadores acima para seguir amigos ou cria a tua primeira publicação."
						/>
					)}
				</div>

				<aside className="feed-right" aria-label="Informação da conta e pedidos">
					<section className="fb-card side-card">
						<div className="side-card-head">
							<h3>Pedidos de seguimento</h3>
							{!user.isGuest && requests.length > 0 && (
								<Link href="/profile#requests">Ver todos</Link>
							)}
						</div>

						{user.isGuest ? (
							<p className="side-muted">
								Estás numa conta de demonstração. Cria uma conta para enviar e receber pedidos de seguimento.
							</p>
						) : requests.length === 0 ? (
							<p className="side-muted">Sem pedidos pendentes de momento.</p>
						) : (
							<div className="side-requests-list">
								{requests.slice(0, 4).map((request) => (
									<div key={request.id} className="side-request-item">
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
												disabled={busyFollowerId === request.followerId}
												onClick={() => void handleAcceptRequest(request.followerId)}
											>
												<Check size={14} />
												Confirmar
											</button>
											<button
												type="button"
												className="btn-secondary-sm"
												disabled={busyFollowerId === request.followerId}
												onClick={() => void handleRejectRequest(request.followerId)}
											>
												<X size={14} />
												Eliminar
											</button>
										</div>
									</div>
								))}
							</div>
						)}
					</section>

					<section className="fb-card side-card">
						<div className="side-account-row">
							<Avatar src={user.avatarUrl} name={user.username} size={44} />
							<div>
								<strong>{user.username}</strong>
								<span>{user.email}</span>
							</div>
						</div>
						{user.isGuest && (
							<p className="demo-badge">Conta de demonstração</p>
						)}
						{!user.isGuest && (
							<Link href="/profile" className="secondary-button full-width-btn">
								Ir para o meu perfil
							</Link>
						)}
					</section>
				</aside>
			</div>
		</AppShell>
	);
}

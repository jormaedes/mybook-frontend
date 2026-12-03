'use client';

import { redirect, useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Calendar, Check, Clock, UserCheck, UserPlus, X } from 'lucide-react';
import { useAuthStore } from '@/components/stores/auth';
import PostList from '@/components/posts/PostList';
import {
	acceptFollowRequest,
	followUser,
	getUserPosts,
	getUserProfile,
	rejectFollowRequest,
	searchUsers,
	unfollowUser
} from '@/lib/api';
import type { FeedPost, PublicUser } from '@/types/types';
import AppShell from '@/components/layout/AppShell';
import Avatar from '@/components/ui/Avatar';

function OtherProfilePageContent() {
	const params = useParams<{ username: string }>();
	const username = decodeURIComponent(params.username);
	const authenticatedUser = useAuthStore((state) => state.user);
	const status = useAuthStore((state) => state.status);
	const [profile, setProfile] = useState<PublicUser | null>(null);
	const [posts, setPosts] = useState<FeedPost[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [followBusy, setFollowBusy] = useState(false);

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

	async function handleFollowAction(action: 'follow' | 'unfollow' | 'accept' | 'reject') {
		if (!profile) return;

		setFollowBusy(true);
		setError(null);
		try {
			if (action === 'follow') {
				const result = await followUser(profile.id);
				setProfile((current) =>
					current
						? {
								...current,
								followStatus: result.follow.status
							}
						: current
				);
			} else if (action === 'accept') {
				await acceptFollowRequest(profile.id);
				setProfile((current) => (current ? { ...current, followStatus: 'ACCEPTED' } : current));
			} else {
				if (action === 'reject') await rejectFollowRequest(profile.id);
				else await unfollowUser(profile.id);

				setProfile((current) =>
					current
						? {
								...current,
								followStatus: null,
								_count: {
									...current._count,
									followers:
										action === 'unfollow'
											? Math.max(0, current._count.followers - 1)
											: current._count.followers
								}
							}
						: current
				);
			}
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : 'Erro ao atualizar amizade');
		} finally {
			setFollowBusy(false);
		}
	}

	if (status === 'loading') {
		return (
			<div className="page-loading">
				<div className="brand-mark-lg">m</div>
				<p>A carregar...</p>
			</div>
		);
	}
	if (status === 'unauthenticated') redirect('/login');
	if (authenticatedUser?.username.toLowerCase() === username.toLowerCase()) redirect('/profile');

	return (
		<div className="profile-page">
			{error && (
				<div className="centered-notice">
					<p className="error-message" role="alert">{error}</p>
				</div>
			)}

			{profile ? (
				<>
					<header className="profile-header-band">
						<div className="profile-header-inner">
							<div className="profile-cover-wrap">
								{profile.coverUrl ? (
									<img src={profile.coverUrl} alt="Imagem de capa" className="profile-cover-img" />
								) : (
									<div className="profile-cover-placeholder" />
								)}
							</div>

							<div className="profile-identity-row">
								<div className="profile-identity-left">
									<div className="profile-avatar-ring">
										<Avatar src={profile.avatarUrl} name={profile.username} size={140} />
									</div>
									<div className="profile-name-block">
										<h1>{profile.username}</h1>
										{profile.bio && <p className="profile-bio">{profile.bio}</p>}
										<div className="profile-meta-chips">
											<span><strong>{profile._count.posts}</strong> publicações</span>
											<span><strong>{profile._count.followers}</strong> amigos</span>
											<span><strong>{profile._count.following}</strong> conexões</span>
										</div>
									</div>
								</div>

								<div className="profile-identity-actions">
									{profile.followStatus === 'ACCEPTED' && (
										<button
											type="button"
											className="secondary-button"
											disabled={followBusy}
											onClick={() => void handleFollowAction('unfollow')}
										>
											<UserCheck size={16} />
											<span>Remover amizade</span>
										</button>
									)}
									{profile.followStatus === 'PENDING' && (
										<button
											type="button"
											className="secondary-button"
											disabled={followBusy}
											onClick={() => void handleFollowAction('unfollow')}
										>
											<Clock size={16} />
											<span>Cancelar pedido</span>
										</button>
									)}
									{profile.followStatus === 'REQUEST_RECEIVED' && (
										<>
											<button
												type="button"
												className="primary-button"
												disabled={followBusy}
												onClick={() => void handleFollowAction('accept')}
											>
												<Check size={16} />
												<span>Aceitar pedido</span>
											</button>
											<button
												type="button"
												className="secondary-button"
												disabled={followBusy}
												onClick={() => void handleFollowAction('reject')}
											>
												<X size={16} />
												<span>Recusar</span>
											</button>
										</>
									)}
									{profile.followStatus === null && (
										<button
											type="button"
											className="primary-button"
											disabled={followBusy}
											onClick={() => void handleFollowAction('follow')}
										>
											<UserPlus size={16} />
											<span>Adicionar amigo</span>
										</button>
									)}
								</div>
							</div>
						</div>
					</header>

					<div className="profile-body-grid">
						<aside className="profile-left-col">
							<section className="fb-card side-card">
								<h3>Apresentação</h3>
								{profile.bio && <p className="side-bio-text">{profile.bio}</p>}
								<ul className="intro-list">
									<li>
										<Calendar size={16} />
										<span>
											Membro desde{' '}
											{new Date(profile.createdAt).toLocaleDateString('pt-PT', {
												month: 'long',
												year: 'numeric'
											})}
										</span>
									</li>
								</ul>
							</section>
						</aside>

						<section className="profile-right-col" aria-label="Publicações do utilizador">
							<div className="fb-card section-title-card">
								<h2>Publicações</h2>
							</div>
							{posts === null ? (
								<div className="fb-card skeleton-card">
									<div className="skeleton-line w-36" />
									<div className="skeleton-line w-full" />
								</div>
							) : (
								<PostList
									posts={posts}
									emptyMessage={`${profile.username} ainda não tem publicações.`}
								/>
							)}
						</section>
					</div>
				</>
			) : !error ? (
				<div className="centered-notice">
					<div className="fb-card skeleton-card">
						<div className="skeleton-line w-36" />
						<div className="skeleton-line w-full" />
					</div>
				</div>
			) : null}
		</div>
	);
}

export default function OtherProfilePage() {
	return (
		<Suspense
			fallback={
				<div className="page-loading">
					<div className="brand-mark-lg">m</div>
					<p>A carregar perfil...</p>
				</div>
			}
		>
			<AppShell>
				<OtherProfilePageContent />
			</AppShell>
		</Suspense>
	);
}

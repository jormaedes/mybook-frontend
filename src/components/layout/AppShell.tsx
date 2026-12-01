'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
	Check,
	ChevronDown,
	Home,
	LogOut,
	User,
	Users,
	X
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import { acceptFollowRequest, getFollowRequests, rejectFollowRequest } from '@/lib/api';
import type { FollowRequest } from '@/types/types';
import UserSearch from '@/components/users/UserSearch';
import ThemeToggle from '@/components/theme/ThemeToggle';
import Avatar from '@/components/ui/Avatar';

interface AppShellProps {
	children: ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
	const pathname = usePathname();
	const user = useAuthStore((state) => state.user);
	const logout = useAuthStore((state) => state.logout);

	const [requests, setRequests] = useState<FollowRequest[]>([]);
	const [requestsOpen, setRequestsOpen] = useState(false);
	const [accountOpen, setAccountOpen] = useState(false);
	const [busyFollowerId, setBusyFollowerId] = useState<number | null>(null);

	const requestsRef = useRef<HTMLDivElement>(null);
	const accountRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!user || user.isGuest) return;

		let active = true;
		async function loadRequests() {
			try {
				const data = await getFollowRequests();
				if (active) setRequests(data.requests);
			} catch {
				// Ignore transient errors in topbar badge
			}
		}

		void loadRequests();
		return () => {
			active = false;
		};
	}, [user]);

	const visibleRequests = !user || user.isGuest ? [] : requests;

	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (requestsRef.current && !requestsRef.current.contains(event.target as Node)) {
				setRequestsOpen(false);
			}
			if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
				setAccountOpen(false);
			}
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				setRequestsOpen(false);
				setAccountOpen(false);
			}
		}

		document.addEventListener('mousedown', handleClickOutside);
		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, []);

	async function handleAccept(followerId: number) {
		setBusyFollowerId(followerId);
		try {
			await acceptFollowRequest(followerId);
			setRequests((current) => current.filter((req) => req.followerId !== followerId));
		} finally {
			setBusyFollowerId(null);
		}
	}

	async function handleReject(followerId: number) {
		setBusyFollowerId(followerId);
		try {
			await rejectFollowRequest(followerId);
			setRequests((current) => current.filter((req) => req.followerId !== followerId));
		} finally {
			setBusyFollowerId(null);
		}
	}

	const isFeedActive = pathname === '/feed';
	const isProfileActive = pathname === '/profile';

	return (
		<div className="app-shell">
			<header className="topbar">
				<div className="topbar-left">
					<Link className="brand" href="/feed" aria-label="Mybook - Início">
						<span className="brand-mark">m</span>
						<span className="brand-word">mybook</span>
					</Link>
					<div className="topbar-search-wrap">
						<UserSearch placeholder="Pesquisar no Mybook" />
					</div>
				</div>

				<nav className="topbar-nav" aria-label="Navegação principal">
					<Link
						href="/feed"
						className={`topbar-tab ${isFeedActive ? 'active' : ''}`}
						aria-label="Feed"
						title="Feed"
					>
						<Home size={22} strokeWidth={isFeedActive ? 2.4 : 2} />
						<span className="topbar-tab-label">Feed</span>
					</Link>
					<Link
						href="/profile"
						className={`topbar-tab ${isProfileActive ? 'active' : ''}`}
						aria-label="Perfil"
						title="Meu perfil"
					>
						<User size={22} strokeWidth={isProfileActive ? 2.4 : 2} />
						<span className="topbar-tab-label">Perfil</span>
					</Link>
				</nav>

				<div className="topbar-actions">
					<div className="popover-wrap" ref={requestsRef}>
						<button
							type="button"
							className={`circle-icon-btn ${requestsOpen ? 'active' : ''}`}
							aria-label="Pedidos de seguimento"
							title="Pedidos de seguimento"
							onClick={() => {
								setRequestsOpen((prev) => !prev);
								setAccountOpen(false);
							}}
						>
							<Users size={19} />
							{visibleRequests.length > 0 && (
								<span className="badge-count">{visibleRequests.length > 9 ? '9+' : visibleRequests.length}</span>
							)}
						</button>

						{requestsOpen && (
							<div className="topbar-popover" role="dialog" aria-label="Pedidos de seguimento">
								<div className="popover-header">
									<h3>Pedidos de seguimento</h3>
									<Link href="/profile#requests" onClick={() => setRequestsOpen(false)}>
										Ver todos
									</Link>
								</div>
								{user?.isGuest ? (
									<p className="popover-empty">Indisponível em conta de demonstração.</p>
								) : visibleRequests.length === 0 ? (
									<p className="popover-empty">Não tens pedidos pendentes.</p>
								) : (
									<div className="popover-list">
										{visibleRequests.map((request) => (
											<div className="popover-request" key={request.id}>
												<Link
													href={`/profile/${encodeURIComponent(request.follower.username)}`}
													className="popover-request-user"
													onClick={() => setRequestsOpen(false)}
												>
													<Avatar src={request.follower.avatarUrl} name={request.follower.username} size={40} />
													<div>
														<strong>{request.follower.username}</strong>
														<span>quer seguir-te</span>
													</div>
												</Link>
												<div className="popover-request-actions">
													<button
														type="button"
														className="btn-primary-sm"
														disabled={busyFollowerId === request.followerId}
														onClick={() => void handleAccept(request.followerId)}
													>
														<Check size={14} />
														Confirmar
													</button>
													<button
														type="button"
														className="btn-secondary-sm"
														disabled={busyFollowerId === request.followerId}
														onClick={() => void handleReject(request.followerId)}
													>
														<X size={14} />
														Eliminar
													</button>
												</div>
											</div>
										))}
									</div>
								)}
							</div>
						)}
					</div>

					<ThemeToggle className="circle-icon-btn" />

					<div className="popover-wrap" ref={accountRef}>
						<button
							type="button"
							className="account-menu-trigger"
							aria-label="Menu da conta"
							aria-expanded={accountOpen}
							onClick={() => {
								setAccountOpen((prev) => !prev);
								setRequestsOpen(false);
							}}
						>
							<Avatar src={user?.avatarUrl} name={user?.username ?? 'M'} size={40} />
							<span className="account-chevron">
								<ChevronDown size={12} />
							</span>
						</button>

						{accountOpen && (
							<div className="topbar-popover account-popover" role="menu">
								<Link
									href="/profile"
									className="account-profile-card"
									onClick={() => setAccountOpen(false)}
								>
									<Avatar src={user?.avatarUrl} name={user?.username ?? 'M'} size={44} />
									<div>
										<strong>{user?.username}</strong>
										<span>Ver o teu perfil</span>
									</div>
								</Link>
								<div className="popover-divider" />
								<ThemeToggle className="popover-menu-item" showLabel />
								<button
									type="button"
									className="popover-menu-item danger"
									onClick={() => {
										setAccountOpen(false);
										void logout();
									}}
								>
									<span className="menu-item-icon"><LogOut size={18} /></span>
									<span>Terminar sessão</span>
								</button>
							</div>
						)}
					</div>
				</div>
			</header>

			<div className="mobile-search-bar">
				<UserSearch placeholder="Pesquisar utilizadores..." />
			</div>

			<main className="app-main">{children}</main>
		</div>
	);
}

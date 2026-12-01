'use client';

import Link from 'next/link';
import { redirect, useParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/components/stores/auth';
import PostItem from '@/components/posts/PostItem';
import { getPost } from '@/lib/api';
import type { FeedPost } from '@/types/types';
import AppShell from '@/components/layout/AppShell';

function PostPageContent() {
	const params = useParams<{ postId: string }>();
	const router = useRouter();
	const status = useAuthStore((state) => state.status);
	const [post, setPost] = useState<FeedPost | null>(null);
	const [error, setError] = useState<string | null>(null);

	const postId = Number(params.postId);
	const isInvalidId = !Number.isInteger(postId) || postId <= 0;

	useEffect(() => {
		if (status !== 'authenticated' || isInvalidId) return;

		let active = true;
		async function loadPost() {
			try {
				const data = await getPost(postId);
				if (active) setPost(data.post);
			} catch (loadError) {
				if (active) {
					setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar publicação');
				}
			}
		}

		void loadPost();
		return () => {
			active = false;
		};
	}, [isInvalidId, postId, status]);

	const displayedError = isInvalidId ? 'ID da publicação inválido' : error;

	if (status === 'loading') {
		return (
			<div className="page-loading">
				<div className="brand-mark-lg">m</div>
				<p>A carregar...</p>
			</div>
		);
	}
	if (status === 'unauthenticated') redirect('/login');

	return (
		<div className="single-post-container">
			<div className="single-post-back">
				<Link href="/feed" className="back-link">
					<ArrowLeft size={16} />
					<span>Voltar ao feed</span>
				</Link>
			</div>

			{displayedError && <p className="error-message" role="alert">{displayedError}</p>}
			{post ? (
				<PostItem
					post={post}
					showComments
					onUpdated={(updated) => setPost(updated)}
					onDeleted={() => router.push('/feed')}
				/>
			) : !displayedError ? (
				<div className="fb-card skeleton-card">
					<div className="skeleton-head">
						<div className="skeleton-circle" />
						<div className="skeleton-lines">
							<div className="skeleton-line w-36" />
							<div className="skeleton-line w-24" />
						</div>
					</div>
					<div className="skeleton-line w-full" />
				</div>
			) : null}
		</div>
	);
}

export default function PostPage() {
	return (
		<Suspense
			fallback={
				<div className="page-loading">
					<div className="brand-mark-lg">m</div>
					<p>A carregar publicação...</p>
				</div>
			}
		>
			<AppShell>
				<PostPageContent />
			</AppShell>
		</Suspense>
	);
}

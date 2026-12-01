'use client';

import Link from 'next/link';
import { redirect, useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import PostItem from '@/components/posts/PostItem';
import { getPost } from '@/lib/api';
import type { FeedPost } from '@/types/types';

function PostPageContent() {
	const params = useParams<{ postId: string }>();
	const status = useAuthStore((state) => state.status);
	const [post, setPost] = useState<FeedPost | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (status !== 'authenticated') return;

		const postId = Number(params.postId);
		if (!Number.isInteger(postId) || postId <= 0) {
			setError('ID da publicação inválido');
			return;
		}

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
	}, [params.postId, status]);

	if (status === 'loading') return <p>Carregando...</p>;
	if (status === 'unauthenticated') redirect('/login');

	return (
		<main>
			<nav>
				<Link href="/feed">Feed</Link>
				{' | '}
				<Link href="/profile">Meu perfil</Link>
			</nav>

			{error && <p role="alert">{error}</p>}
			{post ? <PostItem post={post} showComments /> : !error ? <p>Carregando publicação...</p> : null}
		</main>
	);
}

export default function PostPage() {
	return (
		<Suspense fallback={<p>Carregando publicação...</p>}>
			<PostPageContent />
		</Suspense>
	);
}

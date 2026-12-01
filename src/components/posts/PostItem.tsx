'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import { createComment, likePost, unlikePost } from '@/lib/api';
import type { FeedPost, PostComment } from '@/types/types';
import CommentItem from './CommentItem';

interface PostItemProps {
	post: FeedPost;
	showComments?: boolean;
}

export default function PostItem({ post, showComments = false }: PostItemProps) {
	const user = useAuthStore((state) => state.user);
	const createdAt = new Date(post.createdAt);
	const [liked, setLiked] = useState(() => post.likes?.some((like) => like.userId === user?.id) ?? false);
	const [likesCount, setLikesCount] = useState(post._count?.likes ?? post.likes?.length ?? 0);
	const [comments, setComments] = useState<PostComment[]>(post.comments ?? []);
	const [commentText, setCommentText] = useState('');
	const [busy, setBusy] = useState(false);
	const [commentBusy, setCommentBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setLiked(post.likes?.some((like) => like.userId === user?.id) ?? false);
		setLikesCount(post._count?.likes ?? post.likes?.length ?? 0);
		setComments(post.comments ?? []);
	}, [post, user?.id]);

	async function handleLike() {
		setBusy(true);
		setError(null);
		try {
			const data = liked ? await unlikePost(post.id) : await likePost(post.id);
			setLiked(data.liked);
			setLikesCount(data.likes);
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : 'Erro ao atualizar like');
		} finally {
			setBusy(false);
		}
	}

	async function handleComment(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const content = commentText.trim();
		if (!content) return;

		setCommentBusy(true);
		setError(null);
		try {
			const data = await createComment(post.id, content);
			setComments((current) => [...current, data.comment]);
			setCommentText('');
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : 'Erro ao comentar');
		} finally {
			setCommentBusy(false);
		}
	}

	function handleCommentChanged(comment: PostComment) {
		setComments((current) => current.map((item) => item.id === comment.id ? comment : item));
	}

	function handleCommentDeleted(commentId: number) {
		setComments((current) => current.filter((item) => item.id !== commentId));
	}

	return (
		<article>
			<header>
				{post.author.avatarUrl && (
					<img
						src={post.author.avatarUrl}
						alt=""
						width={48}
						height={48}
						style={{ borderRadius: '50%', objectFit: 'cover' }}
					/>
				)}
				<strong>
					<Link href={`/profile/${encodeURIComponent(post.author.username)}`}>
						{post.author.username}
					</Link>
				</strong>{' '}
				<time dateTime={post.createdAt}>
					{createdAt.toLocaleString('pt-PT', {
						dateStyle: 'medium',
						timeStyle: 'short'
					})}
				</time>
			</header>

			{post.content && <p>{post.content}</p>}

			{post.images.length > 0 && (
				<div>
					{[...post.images]
						.sort((first, second) => first.position - second.position)
						.map((image) => (
							<img
								key={image.id}
								src={image.url}
								alt={`Imagem da publicação de ${post.author.username}`}
								style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
							/>
						))}
				</div>
			)}

			<div>
				<button type="button" disabled={busy} onClick={() => void handleLike()}>
					{liked ? 'Remover like' : 'Colocar like'} ({likesCount})
				</button>
				<Link href={`/post/${post.id}`}>Ver publicação</Link>
			</div>

			{error && <p role="alert">{error}</p>}

			{showComments && (
				<section aria-label="Comentários">
					<h2>Comentários</h2>
					{comments.map((comment) => (
						<CommentItem
							key={comment.id}
							postId={post.id}
							comment={comment}
							postAuthorId={post.authorId}
							onChanged={handleCommentChanged}
							onDeleted={handleCommentDeleted}
						/>
					))}

					<form onSubmit={handleComment}>
						<label htmlFor={`new-comment-${post.id}`}>Adicionar comentário</label>
						<textarea
							id={`new-comment-${post.id}`}
							value={commentText}
							maxLength={500}
							placeholder="Escreva um comentário..."
							onChange={(event) => setCommentText(event.target.value)}
						/>
						<button type="submit" disabled={commentBusy || !commentText.trim()}>
							Comentar
						</button>
					</form>
				</section>
			)}
		</article>
	);
}
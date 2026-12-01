'use client';

import Link from 'next/link';
import {
	Check,
	MessageCircle,
	MoreHorizontal,
	Pencil,
	Send,
	Share2,
	ThumbsUp,
	Trash2
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import { createComment, deletePost, likePost, unlikePost, updatePost } from '@/lib/api';
import type { FeedPost, PostComment } from '@/types/types';
import CommentItem from './CommentItem';
import Avatar from '@/components/ui/Avatar';

interface PostItemProps {
	post: FeedPost;
	showComments?: boolean;
	onUpdated?: (post: FeedPost) => void;
	onDeleted?: (postId: number) => void;
}

export default function PostItem({ post, showComments = false, onUpdated, onDeleted }: PostItemProps) {
	const user = useAuthStore((state) => state.user);
	const createdAt = new Date(post.createdAt);
	const [liked, setLiked] = useState(() => post.likes?.some((like) => like.userId === user?.id) ?? false);
	const [likesCount, setLikesCount] = useState(post._count?.likes ?? post.likes?.length ?? 0);
	const [comments, setComments] = useState<PostComment[]>(post.comments ?? []);
	const [commentText, setCommentText] = useState('');
	const [busy, setBusy] = useState(false);
	const [commentBusy, setCommentBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);

	const [menuOpen, setMenuOpen] = useState(false);
	const [editing, setEditing] = useState(false);
	const [editContent, setEditContent] = useState(post.content ?? '');
	const [postBusy, setPostBusy] = useState(false);

	const menuRef = useRef<HTMLDivElement>(null);
	const commentInputRef = useRef<HTMLInputElement>(null);

	const isOwner = user?.id === post.authorId;

	useEffect(() => {
		if (!menuOpen) return;
		function handleClickOutside(event: MouseEvent) {
			if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
				setMenuOpen(false);
			}
		}
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, [menuOpen]);

	async function handleLike() {
		setBusy(true);
		setError(null);
		try {
			const data = liked ? await unlikePost(post.id) : await likePost(post.id);
			setLiked(data.liked);
			setLikesCount(data.likes);
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : 'Erro ao atualizar gosto');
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

	async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const trimmed = editContent.trim();
		if (!trimmed && post.images.length === 0) return;

		setPostBusy(true);
		setError(null);
		try {
			const data = await updatePost(post.id, { content: trimmed });
			onUpdated?.({
				...post,
				...data.post,
				comments,
				likes: post.likes,
				_count: {
					comments: comments.length,
					likes: likesCount
				}
			});
			setEditing(false);
		} catch (editError) {
			setError(editError instanceof Error ? editError.message : 'Erro ao atualizar publicação');
		} finally {
			setPostBusy(false);
		}
	}

	async function handleDeletePost() {
		setPostBusy(true);
		setError(null);
		try {
			await deletePost(post.id);
			setMenuOpen(false);
			onDeleted?.(post.id);
		} catch (deleteError) {
			setError(deleteError instanceof Error ? deleteError.message : 'Erro ao eliminar publicação');
			setPostBusy(false);
		}
	}

	async function handleShare() {
		if (typeof window === 'undefined') return;
		const url = `${window.location.origin}/post/${post.id}`;
		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2000);
		} catch {
			// Fallback silent if clipboard blocked
		}
	}

	function handleCommentChanged(comment: PostComment) {
		setComments((current) => current.map((item) => item.id === comment.id ? comment : item));
	}

	function handleCommentDeleted(commentId: number) {
		setComments((current) => current.filter((item) => item.id !== commentId));
	}

	const sortedImages = [...post.images].sort((first, second) => first.position - second.position);
	const imageCountClass =
		sortedImages.length === 1
			? 'count-1'
			: sortedImages.length === 2
				? 'count-2'
				: sortedImages.length === 3
					? 'count-3'
					: 'count-4';

	const commentsCount = comments.length || post._count?.comments || 0;

	return (
		<article className="fb-card post-card">
			<header className="post-header">
				<div className="post-header-left">
					<Link href={`/profile/${encodeURIComponent(post.author.username)}`}>
						<Avatar src={post.author.avatarUrl} name={post.author.username} size={40} />
					</Link>
					<div className="post-author">
						<Link href={`/profile/${encodeURIComponent(post.author.username)}`} className="post-author-name">
							{post.author.username}
						</Link>
						<Link href={`/post/${post.id}`} className="post-time">
							<time dateTime={post.createdAt}>
								{createdAt.toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' })}
							</time>
						</Link>
					</div>
				</div>

				{isOwner && (
					<div className="post-menu-wrap" ref={menuRef}>
						<button
							type="button"
							className="post-menu-trigger"
							aria-label="Opções da publicação"
							onClick={() => setMenuOpen((prev) => !prev)}
						>
							<MoreHorizontal size={20} />
						</button>

						{menuOpen && (
							<div className="post-menu-dropdown" role="menu">
								<button
									type="button"
									className="post-menu-item"
									onClick={() => {
										setMenuOpen(false);
										setEditContent(post.content ?? '');
										setEditing(true);
									}}
								>
									<Pencil size={15} />
									<span>Editar publicação</span>
								</button>
								<button
									type="button"
									className="post-menu-item danger"
									disabled={postBusy}
									onClick={() => void handleDeletePost()}
								>
									<Trash2 size={15} />
									<span>{postBusy ? 'A eliminar...' : 'Eliminar publicação'}</span>
								</button>
							</div>
						)}
					</div>
				)}
			</header>

			{editing ? (
				<form className="post-edit-form" onSubmit={handleSaveEdit}>
					<textarea
						value={editContent}
						maxLength={2000}
						rows={3}
						onChange={(event) => setEditContent(event.target.value)}
						placeholder="Escreve algo..."
					/>
					<div className="post-edit-actions">
						<button
							type="button"
							className="btn-secondary-sm"
							disabled={postBusy}
							onClick={() => {
								setEditContent(post.content ?? '');
								setEditing(false);
							}}
						>
							Cancelar
						</button>
						<button
							type="submit"
							className="btn-primary-sm"
							disabled={postBusy || (!editContent.trim() && sortedImages.length === 0)}
						>
							{postBusy ? 'A guardar...' : 'Guardar'}
						</button>
					</div>
				</form>
			) : (
				post.content && <p className="post-content">{post.content}</p>
			)}

			{sortedImages.length > 0 && (
				<div className={`post-image-grid ${imageCountClass}`}>
					{sortedImages.slice(0, 4).map((image) => (
						<a key={image.id} href={image.url} target="_blank" rel="noreferrer" className="post-image-cell">
							<img src={image.url} alt={`Imagem da publicação de ${post.author.username}`} />
						</a>
					))}
				</div>
			)}

			{(likesCount > 0 || commentsCount > 0) && (
				<div className="post-stats-row">
					<div className="post-likes-summary">
						{likesCount > 0 && (
							<>
								<span className="like-badge-icon" aria-hidden="true">
									<ThumbsUp size={11} fill="currentColor" />
								</span>
								<span>{likesCount}</span>
							</>
						)}
					</div>
					{commentsCount > 0 && (
						<Link href={`/post/${post.id}`} className="post-comments-count">
							{commentsCount} {commentsCount === 1 ? 'comentário' : 'comentários'}
						</Link>
					)}
				</div>
			)}

			<div className="post-actions">
				<button
					className={`post-action ${liked ? 'liked' : ''}`}
					type="button"
					disabled={busy}
					onClick={() => void handleLike()}
				>
					<ThumbsUp size={18} fill={liked ? 'currentColor' : 'none'} />
					<span>Gosto</span>
				</button>

				{showComments ? (
					<button
						className="post-action"
						type="button"
						onClick={() => commentInputRef.current?.focus()}
					>
						<MessageCircle size={18} />
						<span>Comentar</span>
					</button>
				) : (
					<Link className="post-action" href={`/post/${post.id}`}>
						<MessageCircle size={18} />
						<span>Comentar</span>
					</Link>
				)}

				<button className="post-action" type="button" onClick={() => void handleShare()}>
					{copied ? <Check size={18} /> : <Share2 size={18} />}
					<span>{copied ? 'Copiado!' : 'Partilhar'}</span>
				</button>
			</div>

			{error && <p className="error-message error-post" role="alert">{error}</p>}

			{showComments && (
				<section className="comments" aria-label="Comentários">
					{comments.length > 0 && (
						<div className="comments-list">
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
						</div>
					)}

					<form className="comment-form" onSubmit={handleComment}>
						<Avatar src={user?.avatarUrl} name={user?.username ?? 'M'} size={32} />
						<div className="comment-input-wrap">
							<input
								ref={commentInputRef}
								value={commentText}
								maxLength={500}
								placeholder="Escreve um comentário..."
								aria-label="Adicionar comentário"
								onChange={(event) => setCommentText(event.target.value)}
							/>
							<button
								className="comment-send-btn"
								type="submit"
								disabled={commentBusy || !commentText.trim()}
								aria-label="Publicar comentário"
							>
								<Send size={15} />
							</button>
						</div>
					</form>
				</section>
			)}
		</article>
	);
}

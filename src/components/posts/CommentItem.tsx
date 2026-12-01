'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import { deleteComment, updateComment } from '@/lib/api';
import type { PostComment } from '@/types/types';
import Avatar from '@/components/ui/Avatar';

interface CommentItemProps {
	postId: number;
	comment: PostComment;
	onChanged?: (comment: PostComment) => void;
	onDeleted?: (commentId: number) => void;
	postAuthorId?: number;
}

export default function CommentItem({ postId, comment, onChanged, onDeleted, postAuthorId }: CommentItemProps) {
	const authenticatedUser = useAuthStore((state) => state.user);
	const [editing, setEditing] = useState(false);
	const [content, setContent] = useState(comment.content);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const canEdit = authenticatedUser?.id === comment.authorId;
	const canDelete = canEdit || authenticatedUser?.id === postAuthorId;
	const createdAt = new Date(comment.createdAt);

	async function handleUpdate(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const trimmed = content.trim();
		if (!trimmed) return;

		setBusy(true);
		setError(null);
		try {
			const data = await updateComment(postId, comment.id, trimmed);
			onChanged?.(data.comment);
			setEditing(false);
		} catch (updateError) {
			setError(updateError instanceof Error ? updateError.message : 'Erro ao editar comentário');
		} finally {
			setBusy(false);
		}
	}

	async function handleDelete() {
		setBusy(true);
		setError(null);
		try {
			await deleteComment(postId, comment.id);
			onDeleted?.(comment.id);
		} catch (deleteError) {
			setError(deleteError instanceof Error ? deleteError.message : 'Erro ao eliminar comentário');
		} finally {
			setBusy(false);
		}
	}

	return (
		<article className="comment-item">
			<Link href={`/profile/${encodeURIComponent(comment.author.username)}`} className="comment-avatar-link">
				<Avatar src={comment.author.avatarUrl} name={comment.author.username} size={32} />
			</Link>

			<div className="comment-content-wrap">
				{editing ? (
					<form className="comment-edit-form" onSubmit={handleUpdate}>
						<label htmlFor={`comment-${comment.id}`} className="sr-only">Editar comentário</label>
						<textarea
							id={`comment-${comment.id}`}
							value={content}
							maxLength={500}
							rows={2}
							onChange={(event) => setContent(event.target.value)}
						/>
						<div className="comment-edit-actions">
							<button type="submit" className="btn-primary-sm" disabled={busy || !content.trim()}>
								{busy ? 'A guardar...' : 'Guardar'}
							</button>
							<button
								type="button"
								className="btn-secondary-sm"
								disabled={busy}
								onClick={() => {
									setContent(comment.content);
									setEditing(false);
								}}
							>
								Cancelar
							</button>
						</div>
					</form>
				) : (
					<div className="comment-bubble">
						<Link
							href={`/profile/${encodeURIComponent(comment.author.username)}`}
							className="comment-author-name"
						>
							{comment.author.username}
						</Link>
						<p className="comment-text">{comment.content}</p>
					</div>
				)}

				{error && <p className="error-message error-inline" role="alert">{error}</p>}

				{!editing && (
					<div className="comment-meta">
						<time dateTime={comment.createdAt}>
							{createdAt.toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })}
						</time>
						{canEdit && (
							<button type="button" disabled={busy} onClick={() => setEditing(true)}>
								Editar
							</button>
						)}
						{canDelete && (
							<button type="button" className="danger-link" disabled={busy} onClick={() => void handleDelete()}>
								Eliminar
							</button>
						)}
					</div>
				)}
			</div>
		</article>
	);
}

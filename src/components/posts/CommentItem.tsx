'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useAuthStore } from '@/components/stores/auth';
import { deleteComment, updateComment } from '@/lib/api';
import type { PostComment } from '@/types/types';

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

	async function handleUpdate(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setBusy(true);
		setError(null);
		try {
			const data = await updateComment(postId, comment.id, content);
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
		<article>
			<p>
				<strong>
					<Link href={`/profile/${encodeURIComponent(comment.author.username)}`}>
						{comment.author.username}
					</Link>
				</strong>
			</p>

			{editing ? (
				<form onSubmit={handleUpdate}>
					<label htmlFor={`comment-${comment.id}`}>Comentário</label>
					<textarea
						id={`comment-${comment.id}`}
						value={content}
						maxLength={500}
						onChange={(event) => setContent(event.target.value)}
					/>
					<button type="submit" disabled={busy}>Guardar</button>
					<button type="button" disabled={busy} onClick={() => {
						setContent(comment.content);
						setEditing(false);
					}}>Cancelar</button>
				</form>
			) : (
				<p>{comment.content}</p>
			)}

			{error && <p role="alert">{error}</p>}
			{(canEdit || canDelete) && !editing && (
				<div>
					{canEdit && <button type="button" disabled={busy} onClick={() => setEditing(true)}>Editar</button>}
					{canDelete && <button type="button" disabled={busy} onClick={() => void handleDelete()}>Eliminar</button>}
				</div>
			)}
		</article>
	);
}

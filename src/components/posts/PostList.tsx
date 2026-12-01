import type { FeedPost } from '@/types/types';
import PostItem from './PostItem';

interface PostListProps {
	posts: FeedPost[];
	onPostUpdated?: (post: FeedPost) => void;
	onPostDeleted?: (postId: number) => void;
	emptyMessage?: string;
}

export default function PostList({
	posts,
	onPostUpdated,
	onPostDeleted,
	emptyMessage = 'Ainda não há publicações para mostrar.'
}: PostListProps) {
	if (posts.length === 0) {
		return (
			<div className="fb-card empty-state-card">
				<p>{emptyMessage}</p>
			</div>
		);
	}

	return (
		<section className="post-list" aria-label="Publicações">
			{posts.map((post) => (
				<PostItem
					key={post.id}
					post={post}
					showComments
					onUpdated={onPostUpdated}
					onDeleted={onPostDeleted}
				/>
			))}
		</section>
	);
}

import type { FeedPost } from '@/types/types';
import PostItem from './PostItem';

interface PostListProps {
	posts: FeedPost[];
}

export default function PostList({ posts }: PostListProps) {
	if (posts.length === 0)
		return <p>Ainda não há publicações.</p>;

	return (
		<section aria-label="Publicações">
			{posts.map((post) => <PostItem key={post.id} post={post} showComments />)}
		</section>
	);
}
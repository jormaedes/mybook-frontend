import Link from 'next/link';
import type { FeedPost } from '@/types/types';

interface PostItemProps {
	post: FeedPost;
}

export default function PostItem({ post }: PostItemProps) {
	const createdAt = new Date(post.createdAt);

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
		</article>
	);
}
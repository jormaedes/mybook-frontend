export interface User {
	id: number;
	username: string;
	email: string;
	avatarUrl: string | null;
	avatarPublicId: string | null;
	coverUrl: string | null;
	coverPublicId: string | null;
	bio: string | null;
	githubId?: string | null;
	isGuest?: boolean;
	createdAt: Date;
}

export interface FeedPostImage {
	id: number;
	url: string;
	publicId: string | null;
	position: number;
	postId: number;
}

export interface FeedPost {
	id: number;
	content: string | null;
	createdAt: string;
	authorId: number;
	author: {
		id: number;
		username: string;
		avatarUrl: string | null;
	};
	images: FeedPostImage[];
}

export interface FeedResponse {
	posts: FeedPost[];
}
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

export interface PostAuthor {
	id: number;
	username: string;
	avatarUrl: string | null;
}

export interface PostComment {
	id: number;
	content: string;
	createdAt: string;
	authorId: number;
	postId: number;
	author: PostAuthor;
}

export interface FeedPost {
	id: number;
	content: string | null;
	createdAt: string;
	authorId: number;
	author: PostAuthor;
	images: FeedPostImage[];
	comments?: PostComment[];
	likes?: Array<{ userId: number }>;
	_count?: {
		comments: number;
		likes: number;
	};
}

export interface FeedResponse {
	posts: FeedPost[];
}

export interface PostResponse {
	post: FeedPost;
}

export interface PostsResponse {
	posts: FeedPost[];
}

export interface CommentResponse {
	comment: PostComment;
}

export interface CommentsResponse {
	comments: PostComment[];
}

export interface LikeResponse {
	liked: boolean;
	likes: number;
}

export interface UserSearchResult {
	id: number;
	username: string;
	avatarUrl: string | null;
	bio: string | null;
	followStatus: FollowStatus;
}

export interface UserSearchResponse {
	users: UserSearchResult[];
}

export interface PublicUser {
	id: number;
	username: string;
	avatarUrl: string | null;
	coverUrl: string | null;
	bio: string | null;
	createdAt: string;
	followStatus: FollowStatus;
	_count: {
		posts: number;
		followers: number;
		following: number;
	};
}

export interface PublicUserResponse {
	user: PublicUser;
}

export type FollowStatus = 'PENDING' | 'REQUEST_RECEIVED' | 'ACCEPTED' | null;

export interface FollowRelation {
	status: 'PENDING' | 'ACCEPTED';
	followingId?: number;
	followerId?: number;
}

export interface FollowResponse {
	follow: FollowRelation;
}

export interface FollowRequest {
	id: number;
	status: 'PENDING';
	createdAt: string;
	followerId: number;
	followingId: number;
	follower: {
		id: number;
		username: string;
		avatarUrl: string | null;
		bio: string | null;
	};
}

export interface FollowRequestsResponse {
	requests: FollowRequest[];
}
import type {
	User,
	FeedResponse,
	PostResponse,
	PostsResponse,
	CommentResponse,
	CommentsResponse,
	LikeResponse,
	UserSearchResponse,
	PublicUserResponse,
	FollowResponse,
	FollowRequestsResponse
} from '@/types/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const GITHUB_AUTH_URL = `${API_URL}/auth/github`;

export function redirectToGithub(): void {
	if (typeof window !== 'undefined') {
		// Redirecionamento completo do browser para o endpoint OAuth do backend
		// eslint-disable-next-line @next/next/no-location-assign-relative-destination
		window.location.href = GITHUB_AUTH_URL;
	}
}

export async function loginFetch(email: string, password: string): Promise<{ user: User }> {
	const response = await fetch(`${API_URL}/auth/login`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		credentials: 'include',
		body: JSON.stringify({ email, password })
	});

	if (!response.ok) {
		const errorData = (await response.json().catch(() => null)) as
			| { errors?: Array<{ msg: string }>; message?: string; error?: string }
			| null;

		if (errorData?.errors && Array.isArray(errorData.errors)) {
			const errorMsg = errorData.errors.map((e) => e.msg).join(', ');
			throw new Error(errorMsg || 'Erro de validação');
		}
		if (errorData?.message) {
			throw new Error(errorData.message);
		}
		if (errorData?.error) {
			throw new Error(errorData.error);
		}
		if (response.status === 401) {
			throw new Error('Email ou palavra-passe incorretos');
		}
		throw new Error('Erro ao efetuar login');
	}

	const data = (await response.json()) as { user: User };
	return data;
}

export async function registerFetch(
	username: string,
	email: string,
	password: string
): Promise<{ user: User }> {
	const response = await fetch(`${API_URL}/auth/register`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		credentials: 'include',
		body: JSON.stringify({ username, email, password })
	});

	if (!response.ok) {
		const errorData = (await response.json().catch(() => null)) as
			| { errors?: Array<{ msg: string }>; message?: string; error?: string }
			| null;

		if (errorData?.errors && Array.isArray(errorData.errors)) {
			const errorMsg = errorData.errors.map((e) => e.msg).join(', ');
			throw new Error(errorMsg || 'Erro de validação');
		}
		if (errorData?.error) {
			throw new Error(errorData.error);
		}
		if (errorData?.message) {
			throw new Error(errorData.message);
		}
		throw new Error('Erro ao criar conta');
	}

	const data = (await response.json()) as { user: User };
	return data;
}

export async function guestLoginFetch(): Promise<{ user: User }> {
	const response = await fetch(`${API_URL}/auth/guest`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		credentials: 'include'
	});

	if (!response.ok) {
		const errorData = (await response.json().catch(() => null)) as
			| { message?: string; error?: string }
			| null;
		throw new Error(errorData?.error || errorData?.message || 'Erro ao entrar como convidado');
	}

	const data = (await response.json()) as { user: User };
	return data;
}

export async function healthAPI(): Promise<{ message: string }> {
	const res = await fetch(`${API_URL}/health`, {
		method: 'GET'
	});
	if (!res.ok)
		throw new Error("Erro de conexão");
	const data = (await res.json()) as { message: string };
	console.log(data);
	return data;
}

export async function getMe(): Promise<{ user: User }> {
	const res = await fetch(`${API_URL}/auth/me`, {
		method: 'GET',
		credentials: 'include'
	});
	if (!res.ok)
		throw new Error("Não autenticado");
	const data = (await res.json()) as { user: User };
	return data;
}

export async function logoutAPI(): Promise<void> {
	const res = await fetch(`${API_URL}/auth/logout`, {
		method: 'POST',
		credentials: 'include'
	});
	if (!res.ok)
		throw new Error("Erro ao terminar sessão");
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
	const response = await fetch(url, {
		...options,
		credentials: 'include'
	});

	if (!response.ok) {
		const errorData = (await response.json().catch(() => null)) as
			| { errors?: Array<{ msg: string }>; message?: string; error?: string }
			| null;

		if (errorData?.errors?.length) {
			throw new Error(errorData.errors.map((error) => error.msg).join(', '));
		}
		throw new Error(errorData?.error || errorData?.message || `Erro na API (${response.status})`);
	}

	if (response.status === 204) {
		return undefined as T;
	}

	return (await response.json()) as T;
}

export async function getPostsFeed(): Promise<FeedResponse> {
	return apiRequest<FeedResponse>(`${API_URL}/posts/feed`);
}

export async function searchUsers(username: string): Promise<UserSearchResponse> {
	const params = new URLSearchParams({ username });
	return apiRequest<UserSearchResponse>(`${API_URL}/users/search?${params.toString()}`);
}

export async function getUserProfile(userId: number): Promise<PublicUserResponse> {
	return apiRequest<PublicUserResponse>(`${API_URL}/users/${userId}`);
}

export interface UpdateProfileInput {
	username?: string;
	email?: string;
	password?: string;
	avatar?: File;
	cover?: File;
}

export async function updateMyProfile(input: UpdateProfileInput): Promise<{ user: User }> {
	const formData = new FormData();
	if (input.username !== undefined) formData.append('username', input.username);
	if (input.email !== undefined) formData.append('email', input.email);
	if (input.password !== undefined) formData.append('password', input.password);
	if (input.avatar) formData.append('avatar', input.avatar);
	if (input.cover) formData.append('cover', input.cover);

	return apiRequest<{ user: User }>(`${API_URL}/users/me`, {
		method: 'PATCH',
		body: formData
	});
}

export async function getUserPosts(userId: number): Promise<PostsResponse> {
	return apiRequest<PostsResponse>(`${API_URL}/posts/user/${userId}`);
}

export async function getPost(postId: number): Promise<PostResponse> {
	return apiRequest<PostResponse>(`${API_URL}/posts/${postId}`);
}

export async function createPost(content: string, images: File[] = []): Promise<PostResponse> {
	const formData = new FormData();
	if (content) formData.append('content', content);
	images.forEach((image) => formData.append('images', image));

	return apiRequest<PostResponse>(`${API_URL}/posts`, {
		method: 'POST',
		body: formData
	});
}

export interface UpdatePostInput {
	content?: string;
	images?: File[];
}

export async function updatePost(postId: number, input: UpdatePostInput): Promise<PostResponse> {
	const formData = new FormData();
	if (input.content !== undefined) formData.append('content', input.content);
	if (input.images) {
		input.images.forEach((image) => formData.append('images', image));
	}

	return apiRequest<PostResponse>(`${API_URL}/posts/${postId}`, {
		method: 'PATCH',
		body: formData
	});
}

export async function deletePost(postId: number): Promise<void> {
	return apiRequest<void>(`${API_URL}/posts/${postId}`, {
		method: 'DELETE'
	});
}

export async function likePost(postId: number): Promise<LikeResponse> {
	return apiRequest<LikeResponse>(`${API_URL}/posts/${postId}/like`, {
		method: 'POST'
	});
}

export async function unlikePost(postId: number): Promise<LikeResponse> {
	return apiRequest<LikeResponse>(`${API_URL}/posts/${postId}/like`, {
		method: 'DELETE'
	});
}

export async function getPostComments(postId: number): Promise<CommentsResponse> {
	return apiRequest<CommentsResponse>(`${API_URL}/posts/${postId}/comments`);
}

export async function createComment(postId: number, content: string): Promise<CommentResponse> {
	return apiRequest<CommentResponse>(`${API_URL}/posts/${postId}/comments`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ content })
	});
}

export async function updateComment(postId: number, commentId: number, content: string): Promise<CommentResponse> {
	return apiRequest<CommentResponse>(`${API_URL}/posts/${postId}/comments/${commentId}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ content })
	});
}

export async function deleteComment(postId: number, commentId: number): Promise<void> {
	return apiRequest<void>(`${API_URL}/posts/${postId}/comments/${commentId}`, {
		method: 'DELETE'
	});
}

export async function followUser(userId: number): Promise<FollowResponse> {
	return apiRequest<FollowResponse>(`${API_URL}/users/${userId}/follow`, {
		method: 'POST'
	});
}

export async function acceptFollowRequest(followerId: number): Promise<FollowResponse> {
	return apiRequest<FollowResponse>(`${API_URL}/users/${followerId}/follow`, {
		method: 'PATCH'
	});
}

export async function unfollowUser(userId: number): Promise<void> {
	return apiRequest<void>(`${API_URL}/users/${userId}/follow`, {
		method: 'DELETE'
	});
}

export async function rejectFollowRequest(followerId: number): Promise<void> {
	return apiRequest<void>(`${API_URL}/users/${followerId}/follow`, {
		method: 'DELETE'
	});
}

export async function getFollowRequests(): Promise<FollowRequestsResponse> {
	return apiRequest<FollowRequestsResponse>(`${API_URL}/users/me/follows/requests`);
}

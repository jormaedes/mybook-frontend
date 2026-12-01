'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { searchUsers } from '@/lib/api';
import type { UserSearchResult } from '@/types/types';

export default function UserSearch() {
	const [query, setQuery] = useState('');
	const [results, setResults] = useState<UserSearchResult[]>([]);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const trimmed = query.trim();
		if (!trimmed) {
			setResults([]);
			setError(null);
			return;
		}

		let active = true;
		const timeout = window.setTimeout(async () => {
			try {
				const data = await searchUsers(trimmed);
				if (active) setResults(data.users);
			} catch (searchError) {
				if (active) {
					setResults([]);
					setError(searchError instanceof Error ? searchError.message : 'Erro ao pesquisar utilizadores');
				}
			}
		}, 250);

		return () => {
			active = false;
			window.clearTimeout(timeout);
		};
	}, [query]);

	return (
		<section aria-label="Pesquisar utilizadores">
			<label htmlFor="user-search">Pesquisar utilizador</label>
			<input
				id="user-search"
				type="search"
				value={query}
				placeholder="Nome de utilizador"
				onChange={(event) => setQuery(event.target.value)}
			/>
			{error && <p role="alert">{error}</p>}
			{query.trim() && results.length === 0 && !error && <p>Nenhum utilizador encontrado.</p>}
			{results.map((result) => (
				<article key={result.id}>
					<Link href={`/profile/${encodeURIComponent(result.username)}`}>
						{result.avatarUrl && <img src={result.avatarUrl} alt="" width={32} height={32} />}
						<strong>{result.username}</strong>
					</Link>
				</article>
			))}
		</section>
	);
}

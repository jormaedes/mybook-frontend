'use client';

import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { searchUsers } from '@/lib/api';
import type { UserSearchResult } from '@/types/types';
import Avatar from '@/components/ui/Avatar';

interface UserSearchProps {
	placeholder?: string;
	className?: string;
}

export default function UserSearch({ placeholder = 'Pesquisar no Mybook', className = '' }: UserSearchProps) {
	const [query, setQuery] = useState('');
	const [results, setResults] = useState<UserSearchResult[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [open, setOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
				setOpen(false);
			}
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				setOpen(false);
			}
		}

		document.addEventListener('mousedown', handleClickOutside);
		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, []);

	useEffect(() => {
		const trimmed = query.trim();
		if (!trimmed) return;

		let active = true;
		const timeout = window.setTimeout(async () => {
			try {
				const data = await searchUsers(trimmed);
				if (active) {
					setResults(data.users);
					setError(null);
				}
			} catch (searchError) {
				if (active) {
					setResults([]);
					setError(searchError instanceof Error ? searchError.message : 'Erro ao pesquisar utilizadores');
				}
			} finally {
				if (active) setLoading(false);
			}
		}, 250);

		return () => {
			active = false;
			window.clearTimeout(timeout);
		};
	}, [query]);

	function handleQueryChange(nextQuery: string) {
		setQuery(nextQuery);
		const trimmed = nextQuery.trim();
		if (!trimmed) {
			setResults([]);
			setError(null);
			setLoading(false);
			setOpen(false);
			return;
		}
		setLoading(true);
		setError(null);
		setOpen(true);
	}

	const hasQuery = query.trim().length > 0;

	return (
		<div ref={containerRef} className={`user-search ${className}`.trim()}>
			<div className="search-field">
				<Search size={16} className="search-icon" />
				<input
					type="search"
					value={query}
					placeholder={placeholder}
					aria-label="Pesquisar utilizadores"
					onFocus={() => setOpen(true)}
					onChange={(event) => handleQueryChange(event.target.value)}
				/>
				{hasQuery && (
					<button
						type="button"
						className="search-clear"
						aria-label="Limpar pesquisa"
						onClick={() => handleQueryChange('')}
					>
						<X size={14} />
					</button>
				)}
			</div>

			{open && hasQuery && (
				<div className="search-results" role="region" aria-label="Resultados da pesquisa">
					{loading && <p className="search-empty">A pesquisar...</p>}
					{!loading && error && <p className="error-message" role="alert">{error}</p>}
					{!loading && !error && results.length === 0 && (
						<p className="search-empty">Nenhum utilizador encontrado.</p>
					)}
					{!loading && !error && results.map((result) => (
						<Link
							className="search-result"
							key={result.id}
							href={`/profile/${encodeURIComponent(result.username)}`}
							onClick={() => handleQueryChange('')}
						>
							<Avatar src={result.avatarUrl} name={result.username} size={36} />
							<div className="search-result-info">
								<strong>{result.username}</strong>
								{result.bio && <span>{result.bio}</span>}
							</div>
						</Link>
					))}
				</div>
			)}
		</div>
	);
}

'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

interface ThemeToggleProps {
	className?: string;
	showLabel?: boolean;
}

const emptySubscribe = () => () => {};

export default function ThemeToggle({ className = '', showLabel = false }: ThemeToggleProps) {
	const { resolvedTheme, setTheme } = useTheme();
	const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

	const isDark = mounted && resolvedTheme === 'dark';
	const label = isDark ? 'Modo claro' : 'Modo escuro';

	return (
		<button
			type="button"
			className={`theme-toggle ${className}`.trim()}
			onClick={() => setTheme(isDark ? 'light' : 'dark')}
			aria-label={mounted ? `Mudar para ${label.toLowerCase()}` : 'Alternar tema'}
			title={mounted ? `Mudar para ${label.toLowerCase()}` : 'Alternar tema'}
		>
			{mounted ? (isDark ? <Sun size={18} /> : <Moon size={18} />) : <Sun size={18} />}
			{showLabel && <span>{mounted ? label : 'Tema'}</span>}
		</button>
	);
}

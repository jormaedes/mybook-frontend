'use client';

interface AvatarProps {
	src?: string | null;
	name: string;
	size?: number;
	className?: string;
}

function getInitials(name: string): string {
	const cleaned = name.trim();
	if (!cleaned) return 'M';
	const parts = cleaned.split(/\s+/);
	if (parts.length >= 2) {
		return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
	}
	return cleaned.slice(0, 2).toUpperCase();
}

export default function Avatar({ src, name, size = 40, className = '' }: AvatarProps) {
	if (src) {
		return (
			<img
				src={src}
				alt={name}
				width={size}
				height={size}
				className={`avatar-img ${className}`.trim()}
				style={{ width: size, height: size }}
			/>
		);
	}

	return (
		<span
			className={`avatar-fallback ${className}`.trim()}
			style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.38)) }}
			aria-hidden="true"
		>
			{getInitials(name)}
		</span>
	);
}

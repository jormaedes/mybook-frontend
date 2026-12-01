'use client';

import { useAuthStore } from "@/components/stores/auth";
import { useState, type FormEvent, Suspense } from "react";
import Link from "next/link";
import { redirect, useSearchParams } from "next/navigation";
import { redirectToGithub } from "@/lib/api";
import { Eye, EyeOff, UserRound } from "lucide-react";
import ThemeToggle from "@/components/theme/ThemeToggle";

function GithubIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
		</svg>
	);
}

function LoginForm() {
	const searchParams = useSearchParams();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const login = useAuthStore((s) => s.login);
	const loginAsGuest = useAuthStore((s) => s.loginAsGuest);
	const user = useAuthStore((s) => s.user);
	const status = useAuthStore((s) => s.status);

	const errorParam = searchParams.get('error');
	const displayedError =
		errorMessage ??
		(errorParam === 'github' ? 'Falha na autenticação com o GitHub. Por favor, tente novamente.' : null);

	async function handleSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setErrorMessage(null);

		const trimmedEmail = email.trim();
		if (!trimmedEmail) {
			setErrorMessage('Email não pode ser vazio');
			return;
		}

		if (!password.trim()) {
			setErrorMessage('A palavra-passe é obrigatória');
			return;
		}

		setIsSubmitting(true);
		try {
			await login(trimmedEmail, password);
		} catch (error: unknown) {
			if (error instanceof Error) {
				setErrorMessage(error.message);
			} else {
				setErrorMessage('Erro ao efetuar login');
			}
		} finally {
			setIsSubmitting(false);
		}
	}

	async function handleGuestLogin() {
		setErrorMessage(null);
		setIsSubmitting(true);
		try {
			await loginAsGuest();
		} catch (error: unknown) {
			if (error instanceof Error) {
				setErrorMessage(error.message);
			} else {
				setErrorMessage('Erro ao entrar como convidado');
			}
		} finally {
			setIsSubmitting(false);
		}
	}

	if (status === 'loading') {
		return (
			<div className="page-loading">
				<div className="brand-mark-lg">m</div>
				<p>A carregar...</p>
			</div>
		);
	}

	if (user && status === 'authenticated') {
		redirect('/feed');
	}

	return (
		<div className="auth-page">
			<div className="auth-top-control">
				<ThemeToggle className="circle-icon-btn" showLabel />
			</div>

			<div className="auth-split">
				<div className="auth-hero">
					<div className="auth-wordmark">mybook</div>
					<p className="auth-tagline">
						O Mybook ajuda-te a comunicar e a partilhar com as pessoas que fazem parte da tua vida.
					</p>
				</div>

				<div className="auth-form-col">
					<div className="fb-card auth-card">
						<h1 className="sr-only">Iniciar sessão no Mybook</h1>

						{displayedError && (
							<div className="error-message" role="alert">
								{displayedError}
							</div>
						)}

						<form className="auth-form" onSubmit={handleSubmit}>
							<div className="auth-field">
								<label htmlFor="email" className="sr-only">Email</label>
								<input
									type="email"
									id="email"
									placeholder="Email"
									autoComplete="email"
									value={email}
									onChange={(event) => setEmail(event.target.value)}
									required
								/>
							</div>

							<div className="auth-field auth-password-wrap">
								<label htmlFor="password" className="sr-only">Palavra-passe</label>
								<input
									type={showPassword ? 'text' : 'password'}
									id="password"
									placeholder="Palavra-passe"
									autoComplete="current-password"
									value={password}
									onChange={(event) => setPassword(event.target.value)}
									required
								/>
								<button
									type="button"
									className="password-toggle-btn"
									aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
									onClick={() => setShowPassword((prev) => !prev)}
								>
									{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
								</button>
							</div>

							<button className="auth-submit-btn" type="submit" disabled={isSubmitting}>
								{isSubmitting ? 'A entrar...' : 'Iniciar sessão'}
							</button>
						</form>

						<div className="auth-divider">
							<span>ou</span>
						</div>

						<div className="auth-alt-actions">
							<button
								className="auth-alt-btn"
								type="button"
								onClick={redirectToGithub}
								disabled={isSubmitting}
							>
								<GithubIcon />
								<span>Continuar com GitHub</span>
							</button>

							<button
								className="auth-alt-btn"
								type="button"
								onClick={handleGuestLogin}
								disabled={isSubmitting}
							>
								<UserRound size={18} />
								<span>Entrar como convidado</span>
							</button>
						</div>

						<div className="auth-rule" />

						<div className="auth-switch-wrap">
							<Link href="/register" className="auth-green-btn">
								Criar nova conta
							</Link>
						</div>
					</div>

					<p className="auth-subnote">
						Mybook · Projeto Odinbook (The Odin Project)
					</p>
				</div>
			</div>
		</div>
	);
}

export default function LoginPage() {
	return (
		<Suspense
			fallback={
				<div className="page-loading">
					<div className="brand-mark-lg">m</div>
					<p>A carregar...</p>
				</div>
			}
		>
			<LoginForm />
		</Suspense>
	);
}

import { Link } from "@tanstack/react-router";
import {
	FormHeader,
	LoginMutation,
	SocialLogin,
} from "@/features/auth/components";

const SOCIAL_LOGIN_ERRORS: Record<string, string> = {
	cancelled: "Login was cancelled.",
	email_missing:
		"That account did not share an email address. Allow access to your email, or sign up with email instead.",
	email_not_verified:
		"Verify the email address of that account first, then try again.",
	email_in_use:
		"You already have an account with this email. Log in the way you did before.",
};

interface LoginPageProps {
	socialLoginError?: string;
}

export function LoginPage({ socialLoginError }: LoginPageProps) {
	return (
		<section className="w-150 space-y-4 2xl:space-y-6">
			<FormHeader
				heading="Welcome Back"
				description="Provide your email to access your account"
			/>
			{socialLoginError && (
				<p
					role="alert"
					className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
				>
					{SOCIAL_LOGIN_ERRORS[socialLoginError] ??
						"Login failed. Please try again."}
				</p>
			)}
			<LoginMutation />
			<SocialLogin orPosition="above" />
			<div className="flex justify-between">
				<p className="text-sm font-medium text-gray-800">Don't have an account?</p>
				<Link
					to="/auth/register"
					className="text-sm font-semibold text-blue-600 underline"
				>
					Sign up
				</Link>
			</div>
		</section>
	);
}

import { FormCheckbox, FormInput, FormPassword } from "@package/form";
import { Button } from "@package/ui";
import { Link } from "@tanstack/react-router";

interface LoginFormProps {
	isPending: boolean;
}

export function LoginForm({ isPending }: LoginFormProps) {
	return (
		<div className="w-full space-y-4">
			<FormInput name="email" label="Email" placeholder="Enter your email" />

			<FormPassword
				name="password"
				label="Password"
				placeholder="Enter your password"
			/>

			<div className="flex flex-row items-center justify-between">
				<FormCheckbox name="checkbox" label="Remember Me" />
				<Link
					to="/auth/forgot-password"
					className="text-sm font-medium text-blue-600 hover:text-blue-500"
				>
					Forgot Password
				</Link>
			</div>

			<Button type="submit" disabled={isPending} className="w-full" size="xl">
				{isPending ? "Logging in..." : "Login"}
			</Button>
		</div>
	);
}

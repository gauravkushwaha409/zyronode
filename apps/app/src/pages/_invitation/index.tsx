import { AuthLayout, Button, toast } from "@package/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { CONFIG } from "@/config";
import { FormHeader } from "@/features/auth/components";
import { useLogoutMutation } from "@/features/auth/hooks";
import {
	clearPendingInvitation,
	savePendingInvitation,
	useAcceptTeamInvitationMutation,
	useInvitationPreviewQuery,
} from "@/features/team-management";
import type { ApiErrorCode } from "@/types";

const SIGNED_OUT_CODES: ApiErrorCode[] = [
	"UNAUTHENTICATED",
	"SESSION_EXPIRED",
	"USER_NOT_FOUND",
];

interface InvitationPageProps {
	token: string;
	authErrorCode: ApiErrorCode | null;
}

export function InvitationPage({ token, authErrorCode }: InvitationPageProps) {
	const invitationQuery = useInvitationPreviewQuery(token);
	const invitation = invitationQuery.data?.data.data;

	// The token is in the URL now, so the guards must not redirect here again.
	useEffect(() => clearPendingInvitation(), []);

	if (invitationQuery.isLoading) {
		return (
			<InvitationLayout>
				<p className="text-sm font-medium text-gray-500">Loading invitation...</p>
			</InvitationLayout>
		);
	}

	if (!invitation) {
		return (
			<InvitationLayout>
				<FormHeader
					heading="Invitation unavailable"
					description={
						invitationQuery.error?.response?.data?.error ??
						"This invitation link is not valid."
					}
				/>
				<Link to="/" className="text-sm font-semibold text-blue-600 underline">
					Go to the app
				</Link>
			</InvitationLayout>
		);
	}

	const inviter = invitation.inviterName ?? "Your team";
	const role = invitation.role ? ` as ${invitation.role.name}` : "";

	return (
		<InvitationLayout>
			<FormHeader
				heading={`Join ${invitation.organization.name}`}
				description={`${inviter} invited ${invitation.email} to join${role}.`}
			/>
			<InvitationActions
				token={token}
				email={invitation.email}
				authErrorCode={authErrorCode}
			/>
		</InvitationLayout>
	);
}

function InvitationLayout({ children }: { children: React.ReactNode }) {
	return (
		<AuthLayout>
			<section className="w-150 space-y-4 2xl:space-y-6">{children}</section>
		</AuthLayout>
	);
}

function InvitationActions({
	token,
	email,
	authErrorCode,
}: InvitationPageProps & { email: string }) {
	const navigate = useNavigate();
	const acceptMutation = useAcceptTeamInvitationMutation();
	const logoutMutation = useLogoutMutation();

	const continueAt = (
		to: "/auth/login" | "/auth/register" | "/verify/email",
	) => {
		savePendingInvitation(token);
		navigate({ to });
	};

	if (authErrorCode && SIGNED_OUT_CODES.includes(authErrorCode)) {
		return (
			<div className="space-y-4">
				<p className="text-sm text-gray-500">
					Log in or create an account with {email} to accept.
				</p>
				<Button
					size="xl"
					className="w-full"
					onClick={() => continueAt("/auth/login")}
				>
					Log in
				</Button>
				<Button
					size="xl"
					variant="secondary"
					className="w-full"
					onClick={() => continueAt("/auth/register")}
				>
					Create an account
				</Button>
			</div>
		);
	}

	const handleAccept = () => {
		acceptMutation.mutate(
			{ token },
			{
				onSuccess: (response) => {
					// Full reload: everything cached belongs to the previous organization.
					window.location.href = `${CONFIG.ENV.APP_URL}/${response.data.data.organizationId}/dashboard`;
				},
				onError: (error) => {
					toast.error(
						error?.response?.data?.error ?? "Could not accept the invitation",
					);
				},
			},
		);
	};

	const handleLogout = () => {
		logoutMutation.mutate(undefined, {
			onSuccess: () => window.location.reload(),
			onError: () => toast.error("Could not log out"),
		});
	};

	return (
		<div className="space-y-4">
			{authErrorCode === "EMAIL_UNVERIFIED" ? (
				<Button
					size="xl"
					className="w-full"
					onClick={() => continueAt("/verify/email")}
				>
					Verify your email first
				</Button>
			) : (
				<Button
					size="xl"
					className="w-full"
					isPending={acceptMutation.isPending || acceptMutation.isSuccess}
					pendingText="Joining..."
					onClick={handleAccept}
				>
					Accept invitation
				</Button>
			)}
			<button
				type="button"
				onClick={handleLogout}
				disabled={logoutMutation.isPending}
				className="w-full cursor-pointer text-center text-sm text-blue-600 underline"
			>
				Not {email}? Log out
			</button>
		</div>
	);
}

import { Button, Typography } from "@package/ui";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/billing/success")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<div className="flex min-h-screen items-center justify-center p-6">
			<div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
				<Typography.H5 className="text-gray-950">
					Subscription updated
				</Typography.H5>
				<Typography.T2 className="mt-2 text-gray-600">
					Your payment was set up successfully. Your plan will be active once Stripe
					confirms the checkout.
				</Typography.T2>
				<Button asChild className="mt-6 w-full">
					<Link to="/billing">Go to billing</Link>
				</Button>
			</div>
		</div>
	);
}

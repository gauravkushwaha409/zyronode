import { createFileRoute } from "@tanstack/react-router";
import ForgotPassword from "@/pages/_auth/forgot-password";

export const Route = createFileRoute("/auth/forgot-password")({
	component: RouteComponent,
});

function RouteComponent() {
	return <ForgotPassword />;
}

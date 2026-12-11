import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/pages/_auth/register";

export const Route = createFileRoute("/auth/register")({
	component: RouteComponent,
});

function RouteComponent() {
	return <RegisterPage />;
}

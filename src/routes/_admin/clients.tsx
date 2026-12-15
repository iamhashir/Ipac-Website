import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/clients")({
	component: ClientsLayout,
});

function ClientsLayout() {
	return <Outlet />;
}

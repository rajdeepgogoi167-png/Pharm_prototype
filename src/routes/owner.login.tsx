import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/owner/login")({
  component: function OwnerLoginRedirect() {
    return <Navigate to="/login" />;
  },
});

import { createFileRoute } from "@tanstack/react-router";
import { StellarApp } from "@/components/stellar-app";

export const Route = createFileRoute("/")({
  component: StellarApp,
});

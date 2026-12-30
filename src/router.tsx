import { createRouter } from "@tanstack/react-router";
import { PageLoader } from "@/components/page-loader";
import { AppErrorComponent } from "@/lib/error-component";
import { previewPathRewrite } from "@/lib/preview-path-prefix";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    rewrite: previewPathRewrite(),
    defaultErrorComponent: AppErrorComponent,
    defaultPendingComponent: PageLoader,
    defaultPendingMs: 0,
  });
}

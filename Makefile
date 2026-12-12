PNPM ?= pnpm
PAGES_BASE_PATH ?= /kemo-design-system
CONTAINER_ENGINE ?= podman
IMAGE ?= kemo-design-system:local

.DEFAULT_GOAL := help

.PHONY: help install codegen lib dev build start pages-build pages-serve pages-e2e lint lint-fix format format-check typecheck test \
	e2e e2e-install gallery check release-check-quick release-check clean container-build container-run park-ui-add park-ui-port

help: ## Show this help
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies and build the design-system manifest
	$(PNPM) install && $(PNPM) --filter @kenmoini/ui --fail-if-no-match lib

codegen: ## Run Panda codegen for @kenmoini/ui
	$(PNPM) --filter @kenmoini/ui --fail-if-no-match codegen

lib: ## Build the @kenmoini/ui Panda manifest (dist/panda)
	$(PNPM) --filter @kenmoini/ui --fail-if-no-match lib

dev: ## Run the UI watcher and the preview app (http://localhost:3000)
	$(PNPM) dev

build: ## Build @kenmoini/ui, then the preview app
	$(PNPM) build

start: ## Serve the built preview app (next start)
	$(PNPM) --filter @kemo/preview --fail-if-no-match start

pages-build: ## Build the static export for GitHub Pages (apps/preview/out)
	NEXT_OUTPUT=export NEXT_PUBLIC_BASE_PATH=$(PAGES_BASE_PATH) $(PNPM) build

pages-serve: ## Serve apps/preview/out the way GitHub Pages does (http://localhost:3101/kemo-design-system/)
	node scripts/pages/serve.mjs apps/preview/out --base $(PAGES_BASE_PATH) --port 3101

pages-e2e: pages-build ## Build the static export, then run the Pages smoke suite
	PAGES_BASE_PATH=$(PAGES_BASE_PATH) $(PNPM) --filter @kemo/preview --fail-if-no-match test:e2e:pages

lint: ## Run ESLint
	$(PNPM) lint

lint-fix: ## Run ESLint with --fix
	$(PNPM) lint:fix

format: ## Format everything with Prettier
	$(PNPM) format

format-check: ## Check formatting with Prettier
	$(PNPM) format:check

typecheck: ## Typecheck all packages
	$(PNPM) typecheck

test: ## Run unit tests (Vitest) and script tests
	$(PNPM) test

e2e: build ## Build, then run the Playwright suite
	$(PNPM) --filter @kemo/preview --fail-if-no-match test:e2e

e2e-install: ## Install the Playwright Chromium browser (once)
	$(PNPM) e2e:install

gallery: build ## Build, then capture the screenshot gallery into docs/gallery (ONLY=blog for one family)
	GALLERY_ONLY="$(ONLY)" $(PNPM) gallery

check: lib lint format-check typecheck test ## Build the Panda manifest, then lint, format check, typecheck and unit tests

release-check-quick: ## Pack @kenmoini/ui into a temporary folder and check the tarball's contents and names
	node scripts/release/check.mjs pack-check

release-check: ## Pack @kenmoini/ui, install it into a fresh Next.js app outside the repo and build it (network, minutes)
	node scripts/release/consumer-check.mjs

clean: ## Remove node_modules and generated output
	$(PNPM) clean

container-build: ## Build the container image (needs network for Google Fonts)
	$(CONTAINER_ENGINE) build -f Containerfile -t $(IMAGE) .

container-run: ## Run the container image on port 8080
	$(CONTAINER_ENGINE) run --rm -p 8080:8080 $(IMAGE)

park-ui-add: ## Add Park UI components: make park-ui-add COMPONENTS="dialog menu"
	@test -n "$(COMPONENTS)" || { echo "COMPONENTS is required, e.g. make park-ui-add COMPONENTS=\"dialog menu\"" >&2; exit 1; }
	node scripts/park-ui/sync.mjs add $(COMPONENTS) && $(PNPM) --filter @kenmoini/ui --fail-if-no-match codegen

park-ui-port: ## Re-apply the Panda v2 port to the vendored Park UI components
	node scripts/park-ui/sync.mjs port

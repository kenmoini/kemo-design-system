# Shared dialogs and form fields (known issue D1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close row D1 of `docs/known-issues.md`: the dialogs, form fields and small hooks that several page families share stop living in `pages/access`, and the dialog plumbing copy-pasted between the Access object tabs and the Deployments list becomes one implementation.

**Architecture:** A pure refactor in `packages/ui`. Task 1 moves files and rewires imports; Task 2 extracts two internal hooks and adopts them in both callers. No behaviour, markup, copy or public export name changes.

**Tech Stack:** React 19, Park UI (Ark UI 5.40) on Panda CSS 2.5, Vitest + Testing Library, Playwright, Next.js 16. No new dependencies.

**Spec:** row D1 in `docs/known-issues.md`. The phase specs under `docs/superpowers/specs/` remain the authority for behaviour; nothing they pin may change.

## Global Constraints

- The public surface of `@kemo/ui` is unchanged: every name exported from `packages/ui/src/index.ts` before this plan is exported after it with the same type, and no new name is added. The new hooks and `FormAlert`, `TabStripScroller`, `useReaderPause`, `errorMessage`, `useRefocusAfter` stay internal (imported by relative path inside the package only).
- No behaviour change: rendered markup, class names, copy, focus order, ARIA and timing stay as they are. Existing tests pass without edits other than import paths (and, in Task 2, none at all for the Access and Deployments page tests).
- After this plan, no file outside `packages/ui/src/pages/access/` imports from `pages/access` except `packages/ui/src/index.ts`.
- Inside `packages/ui/src/**`, styled-system imports are relative and Park components come from `components/ui`; never `~/` or bare `styled-system/`. Synced Park files (`src/components/ui/**` except `password-input.tsx`) are never edited.
- `'use client'` where hooks are used. Prettier `semi: false, singleQuote: true, printWidth: 100, trailingComma: 'all'`; ESLint zero warnings.
- Moves use `git mv` so history follows the files. Stage by explicit path only (never `git add -A` / `git add .`). One commit per task on `main`; do not push.
- Green before every commit, run from the repository root: `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`. Do not start or stop any dev server; the owner's `next dev` on :3000 is never touched.

## Review Focus

1. The export surface: the sorted list of runtime names from `packages/ui/src/index.ts` is identical before and after each task (the implementer records both lists), and `pnpm typecheck` (which covers the preview, a real consumer) passes.
2. No straggler imports: `grep -rnE "from '[^']*access[^']*'" packages/ui/src | grep -v "^packages/ui/src/pages/access/"` prints only the `index.ts` line.
3. Task 2 is behaviour-preserving: the Access and Deployments test files are untouched and pass.

---

### Task 1: Move the shared modules out of `pages/access`

**Files (all under `packages/ui/src/`):**

| From                                                                 | To                                |
| -------------------------------------------------------------------- | --------------------------------- |
| `pages/access/entity-dialog.tsx`, `entity-dialog.test.tsx`           | `components/dialogs/`             |
| `pages/access/confirm-dialog.tsx`                                    | `components/dialogs/`             |
| `pages/access/forms/form-fields.tsx`, `form-fields.test.tsx`         | `components/forms/`               |
| `pages/auth/form-alert.tsx`                                          | `components/forms/form-alert.tsx` |
| `pages/access/tab-strip-scroller.tsx`, `tab-strip-scroller.test.tsx` | `components/tab-strip-scroller/`  |
| `pages/access/use-reader-pause.ts`                                   | `lib/use-reader-pause.ts`         |

- [ ] **Step 1: Record the export surface.** Before any change, write the sorted runtime export names of `packages/ui/src/index.ts` to a scratch file outside the repo (a throwaway Vitest file that does `import * as ui from './index'` and prints `Object.keys(ui).sort()` is the simplest way; delete the throwaway file afterwards and do not commit it).
- [ ] **Step 2: Move the files** with `git mv`, per the table. `form-alert.tsx` moves because `form-fields.tsx` imports it and a shared module must not import from a page family.
- [ ] **Step 3: Add the two index files.**
  - `components/dialogs/index.ts` exports exactly `ConfirmDialog`, `type ConfirmDialogProps`, `EntityDialog`, `type EntityDialogProps`.
  - `components/forms/index.ts` exports exactly the names `pages/access/index.ts` exports from `./forms/form-fields` today (`CheckboxGroupSection` … `useFormSubmit`; copy that export block and repoint it). It does not export `FormAlert`, `errorMessage` or `useRefocusAfter`.
  - `components/tab-strip-scroller/` and `lib/use-reader-pause.ts` get no index and are not exported from the package.
- [ ] **Step 4: Rewire the package index.** In `packages/ui/src/index.ts` add `export * from './components/dialogs'` and `export * from './components/forms'` directly after the `./components/ui` line. In `pages/access/index.ts` delete the `confirm-dialog`, `entity-dialog` and `forms/form-fields` export blocks; leave everything else.
- [ ] **Step 5: Update every import** of the moved files to a relative path to the new location: inside `pages/access/**` (tabs, forms, `entity-tab.tsx`, `access-page.tsx`, tests), `pages/auth/**` (the four pages and `form-pieces.test.tsx`, `register-page.test.tsx` if they import `form-alert`), `pages/blog/subscribe-form.tsx`, `pages/blog/comment-form.tsx`, `pages/forum/reply-composer.tsx`, `pages/forum/composer-page.tsx`, `pages/resources/{resource-detail-shell,shortcuts-dialog,resource-events-tab,resource-yaml-tab}.tsx`, `pages/deployments/{scale-dialog,deployment-detail-page,scope-bar,deployments-list-page}.tsx`, `widgets/event-stream.tsx`. The Deployments files that import `from '../access'` today import from `../../components/dialogs` / `../../components/forms` instead. Fix the relative imports inside the moved files themselves (`styled-system`, `components/ui`, `widgets`, each other).
- [ ] **Step 6: Reword the doc comment** on `EntityDialog` so it no longer says "for the Access forms" (it is the package's form dialog); change no code there.
- [ ] **Step 7: Verify.** Run the Review Focus grep (only the `index.ts` line may remain), re-record the export names and diff against Step 1 (must be identical), then run the full chain from Global Constraints.
- [ ] **Step 8: Commit** as `refactor(ui): lift the shared dialogs, form fields and hooks out of pages/access`.

### Task 2: One implementation of the dialog plumbing

`pages/access/entity-tab.tsx` and `pages/deployments/deployments-list-page.tsx` each hand-roll the same three things: the "one dialog at a time" state (`{ open, view }`, with the view kept after closing so the dialog keeps its content while it animates out), the focus-return region (`regionRef`, `lastFocusRef`, `returnFocus`, and a `Box` with `role="region"`, `tabIndex={-1}`, `outline="none"` and an `onFocus` that records the target), and a `ConfirmDialog` fed from a `confirm` view through six `view?.kind === 'confirm' ? … : …` ternaries.

**Files (under `packages/ui/src/`):**

- Create: `components/dialogs/use-dialog-view.ts`, `components/dialogs/use-return-focus.ts`, `components/dialogs/view-confirm-dialog.tsx`, and one test file `components/dialogs/dialog-plumbing.test.tsx`.
- Modify: `pages/access/entity-tab.tsx`, `pages/deployments/deployments-list-page.tsx`, `docs/known-issues.md`.
- Do not modify: `components/dialogs/index.ts` (the new pieces are internal), any Access or Deployments test file.

**Interfaces:**

```ts
// use-dialog-view.ts
export interface DialogView<V> {
  open: boolean
  /** Kept after closing, so the dialog keeps its content while it animates out. */
  view: V | null
  /** Bumped on every open, so each open can mount a fresh body. */
  key: number
  show: (view: V) => void
  close: () => void
  /** Closes only the dialog that was open at this render: a submit that resolves after its dialog
   * was dismissed and another opened leaves the new one alone. */
  closeThis: () => void
}
export function useDialogView<V>(): DialogView<V>

// use-return-focus.ts
export function useReturnFocus(): {
  /** Spread on the region element (a `Box`); the caller adds `role`, `aria-label`, `outline`. */
  regionProps: {
    ref: RefObject<HTMLDivElement | null>
    tabIndex: -1
    onFocus: (event: FocusEvent<HTMLElement>) => void
  }
  /** For a dialog's `finalFocusEl`: what last had focus in the region, or the region when that is gone. */
  returnFocus: () => HTMLElement | null
}

// view-confirm-dialog.tsx
export interface Confirmation {
  title: string
  description: ReactNode
  confirmLabel: string
  tone: 'danger' | 'default'
  onConfirm: () => void
}
/** `ConfirmDialog` for a "one dialog at a time" view: open while `open` and a confirmation is given. */
export function ViewConfirmDialog(props: {
  open: boolean
  /** The confirm view, or null when the current view is another kind. */
  confirmation: Confirmation | null
  onClose: () => void
  finalFocusEl?: () => HTMLElement | null
}): JSX.Element
```

- [ ] **Step 1: Write the failing tests** in `dialog-plumbing.test.tsx` (TDD: run them red before writing the hooks):
  - `useDialogView`: `show` opens with the view and bumps `key`; `close` sets `open` false and keeps `view`; a `closeThis` captured from an earlier render does nothing after a later `show`, and the current one closes.
  - `useReturnFocus`: after focus lands on a button inside the region, `returnFocus()` is that button; after that button is removed from the document, it is the region element.
  - `ViewConfirmDialog`: renders the alertdialog with the title and confirm label when `open` with a confirmation; clicking the confirm button calls `onConfirm` then `onClose`; renders no dialog when `confirmation` is null.
- [ ] **Step 2: Implement** the three files to the interfaces above. `closeThis` compares the key captured at render with the current state's key, as `entity-tab.tsx` does today. `ViewConfirmDialog` renders `ConfirmDialog` with `open={open && confirmation !== null}`, empty strings for the texts when there is no confirmation, and `tone` falling back to `'default'`.
- [ ] **Step 3: Adopt in `entity-tab.tsx`.** Replace the local `DialogState`, `show`/`close`/`closeThis`, the three focus refs and the `ConfirmDialog` block with the hooks and `ViewConfirmDialog`. The `confirm` member of its `View` union becomes `{ kind: 'confirm' } & Confirmation`. Keep `<Fragment key={dialog.key}>` around the body, the region's `role`/`aria-label`/`outline`, and every public and exported type of the file.
- [ ] **Step 4: Adopt in `deployments-list-page.tsx`** the same way; its local `Confirmation` type is replaced by the shared one. `ScaleDialog` keeps receiving `finalFocusEl={returnFocus}`.
- [ ] **Step 5: Update `docs/known-issues.md`.** Delete row D1 (and nothing else in that table). In the "Tooling, CI, preview infrastructure" table add one row after the last one, id `T10`, Proposed `Document`: Item "Page families still share a few pieces through each other: `LinkComponent` lives in `pages/auth/types`, and `pages/forum` imports `HostLink`, `CopyLinkButton`, `BlogProse` and `formatDate` from `pages/blog`", Why "Internal imports only, no effect on the public surface; lift them when one of those families is next reworked". Run Prettier on the file so the table columns stay aligned.
- [ ] **Step 6: Verify.** Confirm `git diff --stat` shows no Access or Deployments test file, re-check the export names against the list recorded in Task 1 (identical), run the full chain from Global Constraints.
- [ ] **Step 7: Commit** as `refactor(ui): one dialog-view and return-focus implementation for the Access tabs and the Deployments list`.

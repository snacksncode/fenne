# Frontend Agent Guide

## Package Manager

- This frontend uses Bun exclusively. Use `bun install`, `bun run <script>`, and `bunx` for dependency and script operations.
- Never use `pnpm`, `npm`, or `yarn` in this directory. Do not run a different package manager even for linting or one-off commands.
- `bun.lock` is the authoritative lockfile.

## Commits

- Use Conventional Commits format for commit messages, such as `fix: ...`, `feat: ...`, or `chore: ...`.

## App Testing

- Use the top-level Argent tools for iOS Simulator interaction, visual verification, and React Native debugging. Do not use generic computer-use or direct Simulator UI automation when Argent is available.
- Follow Argent's discovery-first workflow: inspect the current screen with `describe`, `debugger-component-tree`, or `screenshot` before tapping, and stop Argent simulator servers when the session ends.

## Data

- Screens read and change data only through the hooks in `data/<domain>.ts`. V1's `api/` gets no new code.
- A change fails at once without a connection, unless it is defined with `defineChange` from `lib/changes.ts`. Which changes may wait is listed in chapter 4 of `../docs/v2/plan-techniczny.md`.
- A waiting change can reach the server twice. Choose its ids and time before it enters the queue, send complete values and make `apply` safe to repeat. Load its module in `app/_layout.tsx` and never rename it.
- Send such a change with `apiFor(householdId)`, so that the server refuses it after the person moves to another household.
- Read data that such a change touches with `useQueryWithChanges`. Do not write optimistic values to the cache or undo them by hand.
- After any other change, call `refresh` with what it changed. The live connection may be down.

## Screens

- Build a screen from `Page` and the elements in `components/native`. When to use which is at the top of `../docs/v2/ekrany.md`. They are all shown, only in development, at `fenne-meals://elements`. `Screen` and `components/ui` are for screens not rebuilt yet; never mix both on one screen.
- `Page` uses the navigation bar, large title and search of the system, and shows messages and refused changes. Do not add safe area insets by hand.
- Styles: `createStyles` under the component and `useStyles()` inside. Take single colors from `useColors()`. Text is always `Text` from `components/native/text`.
- A sheet is a component with `Sheet` as its root. Declare its props in `Sheets` and register it in `components/<domain>/sheets.tsx`, then open it with `present`.
- Call `showMessage({ text, undo })` only after removing something, after merging or splitting products and after adding from the shopping. Any other change is visible on the screen. A query without data yet shows `Pending`.
- Glass and its parents never get an opacity below 1. Animations use `constants/motion.ts` and respect reduced motion.
- `v1/` holds the old screens to look things up in. Whoever replaces one deletes it together with its V1 components and sheets.

## Texts

- Every text is in `i18n/pl` and `i18n/en`, in the file of its domain. Polish plurals need `_one`, `_few` and `_many`.
- Functions that return texts take `t` or the language as an argument. React Compiler keeps results that depend on nothing else, so a hidden global language would not change on the screen.
- Show errors with `errorMessage` or, in forms, `errorMessages`.

## Date Handling

- Reuse the date parsing, formatting, and conversion helpers in `date-tools.ts`.
- If frontend work requires new date-handling behavior, add the reusable helper to `date-tools.ts` instead of implementing date logic inside a component, hook, or feature module.

## Colors

- Frontend colors are declared in `constants/colors.ts`.
- V2 uses the semantic names from `Colors`, in light and dark. The `colors` export with cream and brown is V1's.
- Reuse the color tokens from `constants/colors.ts` instead of hardcoding color values in components, hooks, or feature modules.
- If the frontend needs a new shared color, declare it in `constants/colors.ts` first.

## Forms

- Keep client-side validation aligned with backend domain validation so known-invalid values are rejected before a request.
- Handle structured backend validation errors as part of the form contract. Map field errors to the matching TanStack Form field using its server-error state, and show base/general errors at form level. Do not collapse structured errors into a generic failure message.
- On an invalid submit, scroll the first invalid field into view and focus it when it has an input. Apply this to both client-side validation failures and backend field errors.
- For invalid non-input controls, scroll the control into view and move accessibility focus to it where supported.
- Use `KeyboardAwareScrollView` for scrollable forms with multiple inputs. After focusing an invalid input, call `assureFocusedInputVisible()` after the error UI has had a frame to commit. Account for fixed or sticky form footers in `bottomOffset`; use `extraKeyboardSpace` to extend the available scroll range, not as a substitute for obstruction clearance.

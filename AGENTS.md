# Frontend Agent Guide

## Package Manager

- This frontend uses Bun exclusively. Use `bun install`, `bun run <script>`, and `bunx` for dependency and script operations.
- Never use `pnpm`, `npm`, or `yarn` in this directory. Do not run a different package manager even for linting or one-off commands.
- `bun.lock` is the authoritative lockfile.
- Update Expo with `bunx expo install expo@latest`, then `bunx expo install --fix`. The versions of native libraries come from Expo, not from `latest`. `bunx expo-doctor` has to pass, and the app needs a new build.

## Commits

- Use Conventional Commits format for commit messages, such as `fix: ...`, `feat: ...`, or `chore: ...`.

## Rules That Check Themselves

- `bun run check` checks everything. Run it once, at the end of a bigger change.
- When the same mistake or the same remark comes for the second time, do not add a sentence here. Make it impossible: with the shape of the code, then a type, then a rule of the linter whose message names the way out, then a test. A sentence is only for what needs taste.
- A comment stays in the code only with a link to a problem outside of it. Everything else is said by a name, a type or a test. Our own rules are in `lint/rules.js`, and each has a broken example in `lint/rules.test.ts`.

## App Testing

- Use the top-level Argent tools for iOS Simulator interaction, visual verification, and React Native debugging. Do not use generic computer-use or direct Simulator UI automation when Argent is available.
- Follow Argent's discovery-first workflow: inspect the current screen with `describe`, `debugger-component-tree`, or `screenshot` before tapping, and stop Argent simulator servers when the session ends.

## Data

- Screens read and change data only through the hooks in `data/<domain>.ts`.
- A change fails at once without a connection, unless it is defined with `defineChange` from `lib/changes.ts`. Which changes may wait is listed in chapter 4 of `../docs/v2/plan-techniczny.md`.
- A waiting change can reach the server twice. Choose its ids and time before it enters the queue, send complete values and make `apply` safe to repeat. Load its module in `app/_layout.tsx` and never rename it.
- Send such a change with `apiFor(householdId)`, so that the server refuses it after the person moves to another household.
- Read data that such a change touches with `useQueryWithChanges`. Do not write optimistic values to the cache or undo them by hand. What waiting changes touch is fetched once, after the last of them.
- After any other change, put the answer in the cache (`keepAnswer`) and call `refresh` with what it changed. Nobody waits for the refresh. Only where the screen cannot go on without the fresh data, use `refreshFirst`, which waits at most two seconds. The live connection may be down, and it does not tell a phone about its own changes.
- Read data that is only needed after a touch at that moment, with `readWithChanges` or a hook such as `useIsOnList`. A row that subscribes to a whole list draws itself again after every change in it.
- What takes long to make from the data (a search index, an order by name) is made once for all screens with `rememberLast` or per language with `inLanguage`, from `utils/`.
- `lib/saved-cache.ts` keeps the data on the disk. When the shape of a saved answer changes, raise `SHAPE` there.

## Screens

- Build a screen from `components/ui`. Text is always `Text`, and anything touched that is not a row or a button is `Touch`, both from `components/native`, where the rest of the small shared parts live (`Pending`, `Failed`, `MessageBar`, `Check`). Parts of one domain live in `components/<domain>`, and a route in `app/` puts them together.
- No screen has a native header. A screen that scrolls is a `Page`. A long list builds the same from `usePageScroll`, `usePageTop`, `PageHeader`, `KeyboardScroll` and `Notices`. The top is one bar on every page and sheet (`TopBand`, inside `PageHeader` and `SheetHeader`): the content is blurred behind it and a thin line ends it. What is chosen for the whole page, like the times of recipes, stands in that bar under the title (`below`). Nothing darkens the content at the bottom: it goes behind the glass. Space for the tabs, a `Dock` or the keyboard is only where a screen asks for it. A question that waits for an answer stands in `Notices`. Take the free space at the edges from `usePageTop`, `useDockHeight`, `useFooterHeight` and `useTabsBottom`.
- What floats at the bottom goes in a `Dock`: `GlassField`, `FieldButton`, `DockButton`. One or two `BigButton`s under a screen go in a `Footer`, which stays under the keyboard. Round buttons at the top are `TopButton`, `BackButton` and `CloseButton`. The name of a group is always `GroupTitle` with its `kind`, which gives it the same sign everywhere. Content lies in a `Card` with `Row`, `SwitchRow` or, for a time of the day, `TimeRow` with the wheels of the system in the glass of a `Dropdown` (its `panel`), and choices are `Chips`, or a `Dropdown` around the row whose value is `Chosen`. Where a few can be chosen, only they are seen, and the `Dropdown` `staysOpen`. A dish or a recipe to open is a `DishPaper`, with its whole name, or a `FolderCard` in the folder. Recipes to choose from are always `RecipePages` with a `RecipeList` for every time and a `TimeBar` in the bar at the top, in the layout of `useRecipeLayout`, so both layouts work on every such screen. Without a photo it has the pattern of its main ingredients (`signsOf`), and so has any other place for its picture (`DishPhoto`). A sign is named by `ikona` in the server's `db/catalog.json`, has a drawing in `components/ui/dish-signs.tsx`, and its color in `lib/dish-signs.ts` is the one the food really has. Under a product a recipe has its `DishThumbnail` beside the name and no sign of a time. An amount is a `Pill`, and its editor is an `AmountStepper`. A pill never opens a list: what was chosen from one is `Chosen`. An empty screen is `Empty`. A tab is pulled to refresh with `usePagePull`, or `usePull` for a scroll of its own; on iOS never give a `RefreshControl` a `progressViewOffset`, because the page jumps under the finger.
- The tabs are the system's own where there is Liquid Glass (`system-tabs.tsx`) and drawn by us on Android and older iOS (`our-tabs.tsx`). `TabNavigator` chooses, and both take the tabs from `tab-routes.ts`. What floats is `FLOAT` from the sides, on iOS the same as the system's tabs. Take the space at the bottom of the phone from `useBottomInset`, because inside a tab iOS adds its tabs to the safe area.
- Go to another screen with `go` from `lib/navigation.ts`, to a tab with `goToTab`, or with `backToTab` from a screen above the tabs. `go.back` answers a touch, and `leave` closes a screen whose work is done. A new way goes there, because it also ignores a second quick touch. How a route comes in (sheet, cover) is set in `app/(app)/_layout.tsx`.
- A product has one card, opened from anywhere with `openProduct({ from, ... })` and drawn once in `app/(app)/_layout.tsx`. Its settings and history are screens: `go.productSettings`, `go.productHistory`.
- A button that opens and closes something is one button the whole time: only its symbol changes. Never draw a second one over it and never swap it for another, because glass is still moving under the finger and the swap is seen as a jump. For a menu of a `Dock`, the `Dock` `isDimmed` and that button `isRaised`.
- The timers of everything that is being cooked float on every screen with a place for them: `Timers` from `components/ui/timers.tsx`, with the top of the bars as `bottom`. `Page` has them already. A screen that draws them adds `useTimersHeight()` to the free space under its content. `useTimerEnds` in `app/(app)/_layout.tsx` rings when one ends.
- What opens over a screen without being a sheet or another screen (a menu, unfolded timers) closes with Android's back: `useBackButton`. `PopMenu` and `Dropdown` have it.
- Android's back goes one step back, not out of everything: a step inside a sheet (the size of a package, a search of products) takes it with `useBackButton` and returns to where it was opened.
- Ask a question with `ask` from `lib/ask.ts`. A screen with changes in it asks with `useAskToLeave` before it closes, also when Android goes back. What spins is a `Spinner`.
- A sheet is a `BottomSheet` with `isOpen` and `onClose`, kept next to what opens it, with a `SheetTitle` at the top, or a `SheetHeader` when it has a button that closes. Only the account sheets are opened from many places and waited for: declare them in `components/account/sheets.tsx`, open one with `openSheet` and close with `closeSheets` from `lib/sheets.ts`. Both are the library's own sheets. Their height, the space over the keyboard and the look are set once, in `SheetFrame`.
- Space between things goes 4, 8, 12, 16, 24, 32, by how loosely two things belong together (rule 10 in `../docs/v2/ekrany.md`). Inside one small part it can be what looks right. The larger ones have names in `constants/design.ts`: `BAR_GAP`, `CARD_SPACE`, `GROUP_SPACE`, `TITLED_SPACE`. Give a small thing a real frame of 44 instead of `hitSlop` that reaches over its neighbour. `Notices` tells its height with `onHeight`, so that the last row can be moved above a question.
- Styles: `createStyles` under the component and `useStyles()` inside, or `StyleSheet.create` when there are no colors in it. Take single colors from `useColors()`.
- Call `showMessage({ text, undo })` only after deleting a whole recipe, its photo or a product, after merging or splitting products and after moving to another household. Any other change is visible on the screen. A query without data yet shows `Pending`.
- Every screen shows its data at once. It draws what the cache has and refreshes it behind the scenes, never waits for the server when there is something to show, and never holds back data to avoid a blink. Only the first time ever there is a skeleton, also at once. What a screen shows is fetched by `fetchEverything` (`data/everything.ts`) at the start; add new data of a screen there.
- Glass is `Glass` from `components/native/glass`: everything that floats, every menu of options, and every button that stands by itself, such as `BigButton` and the stepper. A button of glass is `GlassTouch`: Liquid Glass stretches and shines under the finger by itself, and what is touched has to be inside it. How much it grows cannot be set, so `GlassTouch` gets a bit smaller at the same time; keep `BUTTON_GAP` between buttons side by side, and leave room for it in anything that cuts off its edges, like a horizontal list. What only tells something is the same glass without a reaction. Glass with several things to touch gets `isAlive`. Never change the `tint` of glass while it is touched, because that stops it. A switch is `Switch`, on iOS the system's own. Which system it is, and what stands in for Liquid Glass, is known only inside these components, never where they are used. There it is a full color with the same thin line, without a shadow or a shine. Cards and fields in a form are solid. In the light mode it stays see-through with a little cream in it, never covered with white, and the `scrim` under a menu is as light as in iOS, so that nothing glows. Glass and its parents never get an opacity below 1. Animations respect reduced motion.
- What appears after a screen is there also goes away with motion: `appear` and `vanish` for everything, and `moving` as `layout` of what is around. What comes or goes only fades, and never changes its size or flies in from elsewhere. Only a menu also grows a bit (`grow`, `shrink`), out of what has opened it. What changes its place has `spring`, also after a finger has let it go: nothing bounces and nothing waits with a delay. Keep it as plain as in the apps of Apple. A symbol that becomes another is a `Swap`, the mark of the chosen one in a bar is a `Bubble`. Whatever comes, goes or moves on a screen is a `MovingView`, and what floats over a screen, such as a menu or a message, is a `FloatingView`. Every screen is in a `Still` that keeps all of them off until it has been on the screen for a moment, so nothing moves by itself when a screen opens. A list that draws its rows while it is scrolled gives `Still` the names of all of them as `rows`, and each `MovingView` its `row`, because scrolling to a row is not its coming. Once Expo has Reanimated 4.8, `Still` can go.
- A scroll has its `refreshControl` always or never. On iOS adding or removing it makes everything in the scroll anew, and all the pictures flash.
- When the place of one thing depends on the size of another, take the size from `useSize`, which knows it before the first frame. `onLayout` alone is one frame late, so the screen jumps.
- A long list draws only what is near the screen, with `useMoved`. What nobody sees yet, such as another tab or the next day, is drawn in its turn with `useIdleTurn`, and never while something slides.
- A page that is long but not a list, such as the shopping, draws its first screen at once and the rest with `useInParts`. Where every letter draws many rows, they come from `useDeferredValue`, so that the field never waits for them.
- A search has no motion at all: its results change with every letter, so they are simply there. What still fits keeps its key and is not drawn anew. A few rows are `FoundRows`, recipes are `RecipeList`, and a list with `MovingView`s gets `isStill` in its `Still`. First comes what is seen over the keyboard, the rest a frame later.
- A picture on a card is there in the same frame as the card. `ReadyPictures` puts photos, signs and patterns in the memory when nothing else happens. An `Image` with a picture that comes back has `cachePolicy="memory-disk"`, because by default `expo-image` always reads the disk, which is later. A photo never fades in. While `RecipePhoto` downloads one, there is a pot, and when it cannot, the pattern of the ingredients. The splash screen waits for the photos of the next dishes (`readyFirstPhotos`), at most 300 ms.
- Planning a dish does not wait for the server: the screen closes and the dish is in the Menu. When it fails, the dish goes away and a message says it.
- Text that has to change while somebody writes it, such as a comma into a dot, is changed on the native side (`NumberField`). A `value` that JavaScript corrects is drawn a moment later, and the field blinks. The layout is late in the same way, so nothing next to the field is moved by it while somebody writes: what follows the text is moved from `drawn`, or stands still (`AmountStepper`).
- A picture that repeats is an `expo-image` with a size of its own, such as `SignPattern`. The `Image` of React Native repeats it three times too large in a release build.
- Measure speed in a release build, and count only what is late while something moves. A debug build is several times slower in other places.
- Small glass never fades: iOS draws it in a much stronger color while it is partly transparent. Only a menu may, because the screen behind it gets dark at the same time. A pill or a round button is simply there or not, also in a row that fades, and a bar comes from below (`rise`, `sink`). Nothing in such glass has its own `exiting`, because it would keep the glass there. A pill that is touched to go away is a `FadingPill`. Its size never changes with the layout either, because then it is drawn anew in every frame. Where a button becomes another one, only the words on it change (`Swap`).
- A worklet called inside `useAnimatedStyle` or `useAnimatedReaction` hides the shared values it reads, so nothing runs when they change. Put what several of them need in a `useDerivedValue`.
- In tests nothing moves: `test/reanimated.ts` stands in for Reanimated everywhere. A test adds only what it checks itself.
- When to use what is at the top of `../docs/v2/ekrany.md`.

## Traps Of The Phones

- iOS uses the field of the previous step or of a closed screen again. A field that takes the place of another one gets the keyboard with `useFocus()` and not with `autoFocus`, all steps of a sheet have one field, and a placeholder sets its own line height.
- iOS draws a line of Satoshi in a field higher than React Native counts. The height is in `constants/design.ts`, also for a name that is only read.
- iOS draws new glass in a wrong color when it is scaled or partly transparent. A page with glass is moved away and never faded, and between reading and writing a recipe the glass goes first.
- iOS measures a tab before it is shown and says that nothing is above it. `TabStack` waits for the right size.
- iOS blurs the top of everything that scrolls, so a menu scrolls only where the phone is too small.
- iOS ignores `StatusBar` on a screen that covers everything. The color of the clock is an option of that screen.
- Android has no gestures in an overlay without a root of its own (`message-bar.tsx`).
- Android's back hides the keyboard but leaves the cursor in the field: `useLeaveField`.
- Android forgets what was shared together with the app, so `lib/shared.ts` keeps it on the disk.
- The system's picker of dates writes AM and PM on some phones, while both of our languages have 24 hours. A time is chosen with `TimeRow`.

## Texts

- Every text is in `i18n/pl` and `i18n/en`, in the file of its domain. Polish plurals need `_one`, `_few` and `_many`.
- Functions that return texts take `t` or the language as an argument. React Compiler keeps results that depend on nothing else, so a hidden global language would not change on the screen.
- Show errors with `errorMessage` next to what failed, with `showError` as a message, or, in forms, with `errorMessages`. `useAttempt` and `useSave` do it for a single change and for the main button of a sheet.
- A field takes its caret with `caret(c.active)`, and the one that gets the keyboard as it appears takes `useFocus()`. Android draws a line only as high as its last nested `Text` and takes a fully transparent color for none.

## Speed

- React Compiler compiles every component and hook. Code that it cannot read, such as `finally` or `??=`, goes to a function outside of the component. It does not keep a function that changes a ref, so what many rows get is made without one.
- `babel.config.js` takes only the used icons of `lucide-react-native` and functions of `date-fns`. Import a language of `date-fns` from its own file.
- The other tabs are drawn in the background, one by one, right after the start (`TabStack`). A tab must not do anything to the outside before `useIsFocused` says that it is open.

## Colors

- A component takes a color by its role from `useColors()` or `createStyles`. A missing role is added to `constants/colors.ts` first.
- Colors go in pairs: on `x` lies `onX`, and on `page`, `card`, `field` and `floating` lie `onSurface` and `onSurfaceMuted`. `onSurfaceFaint` is only for symbols.
- In both modes a card is only a little lighter than the page, and a 1 pt line in `cardOutline` holds it. `useCard()` gives both. Nothing has a shadow on either system, also not a sheet or a row under the finger, which gets a line in `active`. So has a field, a tile and a group of rows, each on its own radius; a dish has the `outline` of its time. A photo of a dish on its card has `photoOutline`, which is seen only in dark, where its shaded end would be lost in the page. A filled button, a pill, a chip and a sheet have none. Rows in a card are divided by `divider`.
- `primary` is only for the one main button of a screen, always with dark words, and a bit lighter in the light mode, where the same orange looks darker. Orange words are `accent`, a caret is `active`, an amount or a time that can be changed is `pill`, and what is chosen, also the current step, is `selected`. A time of the day, chosen or only named, always has its own color: `TimeChip`, or `Glass` with `selected` of `useMealColors()`.
- The light mode is as bright as the dark one: what is filled with a color is light with dark signs on it (`primary`, `pill`), never a deep color with white. The one exception is the tick: in light it is white on green, in dark it is dark on a bright green. Only words are deep (`accent`, `good`). A symbol next to them is brighter than a word: `accentIcon`, `goodIcon`.
- What is filled with a color has a line of the same hue, darker (`pillOutline`, `tileDoneOutline`, `primaryOutline`, `outline` of a meal), and everything on it is of that hue too. A neutral line never goes around a color. Colored glass has a bright edge by itself, so nothing is drawn or painted over it.
- Aisles and times of the day have families of their own: `useAisleColors(id)` and `useMealColors()`. Symbols on a tile are `onTile`, words are `name`.
- A screen first has to work in greyscale. Color never says anything alone.
- `constants/colors.test.ts` checks the contrast. Add every new pair to it. When it fails, change the color, not the limit.

## Forms

- Keep client-side validation aligned with backend domain validation so known-invalid values are rejected before a request.
- Handle structured backend validation errors as part of the form contract. Map field errors to the matching TanStack Form field using its server-error state, and show base/general errors at form level. Do not collapse structured errors into a generic failure message.
- On an invalid submit, scroll the first invalid field into view and focus it when it has an input. Apply this to both client-side validation failures and backend field errors.
- For invalid non-input controls, scroll the control into view and move accessibility focus to it where supported.
- Use `KeyboardAwareScrollView` for scrollable forms with multiple inputs. After focusing an invalid input, call `assureFocusedInputVisible()` after the error UI has had a frame to commit. Account for fixed or sticky form footers in `bottomOffset`; use `extraKeyboardSpace` to extend the available scroll range, not as a substitute for obstruction clearance.

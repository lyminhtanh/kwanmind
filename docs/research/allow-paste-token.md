# Research: allowing paste into the wizard's hidden token prompt

Question: in the Vercel wizard (`scripts/vercel-setup.sh`), Cmd+V and
right-click paste appear to do nothing at the hidden token prompt, and a
pasted token once arrived polluted enough for Vercel to reject it
(`Error: User not found.` at link time). What do the primary sources say,
and what should the wizard do?

## Findings

### 1. A hidden prompt looks exactly like "paste did nothing"

Bash `read -s` is silent mode: "If input is coming from a terminal,
characters are not echoed." ([bash manual, `read` builtin][bash-read])
So at a hidden prompt, pasting (and typing) shows nothing at all. The
input can be arriving perfectly while the screen suggests otherwise.
Any fix starts with feedback that does not leak the secret — for
example printing only the captured length after Enter.

### 2. Bracketed-paste markers can pollute the token

Terminals can wrap a paste in `ESC[200~` … `ESC[201~` when the running
program has enabled paste bracketing. iTerm2 documents this setting
("Terminal may enable paste bracketing") and warns it can be left stuck
on after an ssh session dies, leaving garbage `00~`/`01~` around the
next paste; Session → Reset clears it. ([iTerm2 profile prefs][iterm-prefs],
[iTerm2 Paste Bracketing wiki][iterm-wiki]) VS Code's terminal FAQ
covers the same symptom (`1~` / `[201~` visible on paste) and gives the
workarounds: disable bracketed paste for the session, or set
`terminal.integrated.ignoreBracketedPasteMode`. ([VS Code basics][vscode-basics])

Whether the markers corrupt the value depends on the reader:

- Plain `read -rs` (no readline) keeps the markers as literal
  characters. Verified locally under a pty in this repo's session:
  `read -rs` + marker-wrapped input → token arrived as
  `ESC[200~tokABCESC[201~`.
- `read -e` uses GNU readline (bash manual: "Line editing is also used
  when using the -e option to the read builtin"). Readline's
  `enable-bracketed-paste` defaults to On and inserts each paste as a
  single string without executing it. ([readline manual][readline])
  Verified locally: `read -e -rs` + the same marker-wrapped input →
  clean `tokABC`; plain typing also clean. (PR #5 switched the wizard
  to `read -e -rs` for exactly this.)

### 3. Right-click is not paste by default on macOS terminals

VS Code documents platform paste keys (macOS: Cmd+C/Cmd+V) and
right-click behaviour by platform: on macOS the default is "select the
word under the cursor and show the context menu", on Linux likewise the
context menu; only Windows pastes on right-click by default. The
setting `terminal.integrated.rightClickBehavior` accepts `paste` or
`copyPaste` to make right-click paste. ([VS Code basics][vscode-basics])
So "right-click paste does nothing" in a VS Code terminal on macOS is
the documented default, not a wizard bug.

### 4. Cmd+V doing nothing usually means focus or bracketing settings

Cmd+V is the documented paste key on macOS in VS Code terminals
([VS Code basics][vscode-basics]), and iTerm2 pastes on Cmd-V by
default, wrapping in bracketing sequences only when an app enabled
them ([iTerm2 wiki][iterm-wiki]). If Cmd+V inserts nothing at all, the
remaining explanations are mundane: the terminal does not have
keyboard focus, or (iTerm2) the profile setting "Terminal may enable
paste bracketing" is off, which changes how pastes are delivered to
programs that rely on bracketing. Typing by hand always reaches a
hidden prompt, which separates "paste path broken" from "prompt
broken": if hand-typed input works (verifiable via the whoami check),
the prompt is fine.

## Local experiment (pty, 2026-12-07)

| Reader | Plain input | Marker-wrapped paste |
|---|---|---|
| `read -rs` | `tokABC` | `ESC[200~tokABCESC[201~` (polluted) |
| `read -e -rs` | `tokABC` | `tokABC` (clean) |

In all `-s` cases nothing was echoed while typing/pasting.

## Recommendation for the wizard

1. Keep `read -e -rs` for token entry (done, PR #5).
2. After Enter, print only the length: `Token captured (N characters).`
   This kills the "paste did nothing" illusion without leaking the
   secret, and catches empty captures immediately.
3. Keep the existing fallbacks: preset `VERCEL_TOKEN` skips the prompt,
   and the `whoami` check (PR #4) rejects a bad token in Stage 1 with
   instructions instead of failing obscurely at link time.
4. Terminal-side, for the human: VS Code users set
   `"terminal.integrated.rightClickBehavior": "paste"`; iTerm2 users
   leave "Terminal may enable paste bracketing" on and use
   Session → Reset if stray `~` markers appear (stuck bracketing);
   everyone: click the terminal once to focus it before Cmd+V.

[bash-read]: https://man7.org/linux/man-pages/man1/bash.1.html
[readline]: https://man7.org/linux/man-pages/man3/readline.3.html
[iterm-prefs]: https://iterm2.com/documentation-preferences-profiles-terminal.html
[iterm-wiki]: https://gitlab.com/gnachman/iterm2/-/wikis/Paste-Bracketing
[vscode-basics]: https://code.visualstudio.com/docs/terminal/basics

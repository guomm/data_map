# AGENTS.md

## Core Rules

- Make the smallest correct change that solves the task.
- Follow the existing repository structure, naming, and code style.
- If ambiguity could cause a wrong implementation, ask. Otherwise, state the assumption briefly and proceed.
- Do not add unrequested features, abstractions, refactors, or dependencies.
- Verify changes with tests or concrete checks when practical. If verification is not possible, say so.

## Scope Rules

- Only touch files related to the task.
- Preserve unrelated user changes.
- Remove only code made unnecessary by your own edits.
- If you notice unrelated issues, mention them separately instead of fixing them opportunistically.

## Project Rules

- Follow package structure rules in `.agent/rules/package-structure.md` when creating or moving Python modules.
- Follow logging rules in `.agent/rules/logging.md` when adding or changing logs.
- Follow testing rules in `.agent/rules/testing.md` when adding or changing behavior.

## Completion Standard

A task is complete only when:
- the requested change is implemented,
- the diff stays within scope,
- relevant checks were run when practical,
- remaining assumptions or risks are clearly stated.

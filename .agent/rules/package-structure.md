# Package Structure Rules

Apply these rules when creating new Python files, packages, or moving code.

## General

- Follow the existing repository structure first.
- Put new code into the most specific existing module that matches its responsibility.
- Create a new module only when the responsibility is clearly distinct.
- Do not create one-off helper modules for trivial logic.

## Imports

- Prefer explicit imports.
- Do not use wildcard imports.
- Prefer absolute imports if that is the project convention.
- Avoid introducing circular imports.

## Naming

- Use `snake_case` for files, modules, and packages.
- Use descriptive names based on responsibility, not implementation detail.
- Avoid redundant names like `user_service.py` inside a `services/` package unless the repo already uses that pattern.

## Layering

If the repository uses layered backend structure, keep responsibilities separated:

- `api/`: request handling, HTTP mapping, validation entrypoints
- `services/`: business logic and orchestration
- `repositories/`: persistence and database access
- `models/`: ORM or persistence models
- `schemas/`: request/response or data contract models
- `core/`: settings, infrastructure, shared foundations
- `utils/`: small reusable helpers without business ownership

Do not move code across layers unless required by the task.

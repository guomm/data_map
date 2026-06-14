# Testing Rules

Apply these rules when behavior changes or bugs are fixed.

## Expectations

- For bug fixes, add or update a test that would fail before the fix when practical.
- For new behavior, add tests covering the expected behavior when the repository has a test suite.
- For refactors, preserve behavior and rely on existing tests unless behavior intentionally changes.

## Verification Order

Prefer verification in this order:

1. narrow tests covering the changed behavior
2. broader relevant test suite
3. lint/type/static checks used by the project
4. manual verification when automation is unavailable

## Scope

- Do not add a large new testing framework unless requested.
- Keep tests close to the changed behavior.
- Do not rewrite unrelated tests.

## Reporting

If you could not run tests or checks, say exactly what was not run.

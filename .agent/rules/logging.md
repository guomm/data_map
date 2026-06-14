# Logging Rules

Apply these rules when adding or modifying logs.

## General

- Use the project's existing logging approach.
- Prefer structured logs if the project supports them.
- Log meaningful events, failures, and important state transitions.
- Keep log volume proportional to operational value.

## Safety

- Never log secrets, tokens, passwords, cookies, or raw credentials.
- Never log full sensitive payloads.
- Redact or omit sensitive fields.

## Request Logs

For HTTP request logging, include these fields when supported by the project:

- `request_id`
- `method`
- `path`
- `status_code`
- `latency_ms`

## Error Logs

When logging failures, include useful diagnostic context such as:

- operation name
- stable identifiers
- exception type
- request or task correlation id

Do not dump large unfiltered objects into logs.

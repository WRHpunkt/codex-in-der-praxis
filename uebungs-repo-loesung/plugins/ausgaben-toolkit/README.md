# ausgaben-toolkit

Plugin from the practice book "OpenAI Codex in der Praxis".

- Skill `uebergabe-pruefen`: read-only handoff report from the Git diff and observed test output.
- PreToolUse hook: blocks edits in `data/` and changes to existing files in `tests/fixtures/`.
  These paths are hard-coded. In another project the hook protects the same paths.
- MCP server `openaiDeveloperDocs`: the OpenAI developer docs.

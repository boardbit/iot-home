# BMAD Skills Module

Create and manage reusable Skills for AI agents.

## Overview

This module provides standardized workflows for:
- Creating new skills
- Validating skill quality
- Packaging skills for distribution

## Quick Start

```bash
# Create a new skill
/bmad-skills-create-skill

# Validate a skill
/bmad-skills-validate-skill .agents/skills/my-skill

# Package a skill
/bmad-skills-package-skill .agents/skills/my-skill
```

## What is a Skill?

A Skill is a modular, self-contained package that extends AI agent capabilities:

```
skill-name/
├── SKILL.md          # Skill definition and instructions
├── scripts/          # Executable scripts (optional)
├── examples/         # Usage examples (optional)
├── references/       # Reference docs (optional)
└── assets/           # Static assets (optional)
```

## Commands

| Command | Description |
|---------|-------------|
| `/bmad-skills-create-skill` | Create new skill |
| `/bmad-skills-validate-skill <path>` | Validate skill |
| `/bmad-skills-package-skill <path>` | Package skill |

## Agents

| Agent | Purpose |
|-------|---------|
| `skill-dev` | Guides skill creation |
| `skill-validator` | Validates skill quality |

## Skill Standards

1. **SKILL.md Required** - Must have valid frontmatter
2. **Clear Description** - Must include "when to use" triggers
3. **Tested Scripts** - All scripts must be tested
4. **No Extraneous Files** - No README, CHANGELOG, etc.

## Examples

See `.agents/skills/` for example skills:
- `chrome-devtools-mcp` - Chrome DevTools debugging
- `puppeteer-screenshot` - Screenshot capture and analysis

## Documentation

- Agents: `agents/`
- Workflows: `workflows/`
- Templates: `templates/`

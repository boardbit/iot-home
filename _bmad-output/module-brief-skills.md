---
name: skills
code: SKILLS
description: Create and manage reusable Skills for AI agents. Provides standardized workflows for skill development, validation, and packaging.
author: JZ
date: 2026-02-27
version: 1.0.0
---

# Module Brief: Skills

## Vision

Build a BMAD-compliant module for creating, validating, and managing reusable Skills that extend AI agent capabilities. Skills are modular, self-contained packages providing specialized knowledge, workflows, and tools.

## Problem Statement

Currently, skill creation lacks standardization:
- No consistent structure across projects
- No validation workflow for skill quality
- No packaging mechanism for distribution
- No documentation standards

## Solution

Create a Skills module with:
1. **Standardized skill structure** (SKILL.md + scripts/ + examples/)
2. **Create workflow** for guided skill development
3. **Validate workflow** for quality assurance
4. **Package workflow** for distribution

## Target Users

- AI Agent developers creating reusable capabilities
- Teams sharing common automation scripts
- Projects needing specialized domain knowledge

## Scope

### In Scope
- Skill structure templates
- Create skill workflow
- Validate skill workflow
- Package skill for distribution
- Example skill library

### Out of Scope
- Skill marketplace
- Skill versioning system
- Skill runtime environment

## Success Criteria

- [ ] Can create a new skill using workflow
- [ ] Can validate skill structure and content
- [ ] Can package skill as `.skill` file
- [ ] Skills follow consistent structure
- [ ] Clear documentation and examples

## Module Components

### Agents
| Agent | Purpose |
|-------|---------|
| skill-dev | Guides skill creation and development |
| skill-validator | Validates skill structure and quality |

### Workflows
| Workflow | Purpose |
|----------|---------|
| create-skill | Create new skill from scratch |
| validate-skill | Validate existing skill |
| package-skill | Package skill for distribution |

## Technical Stack

- Node.js for scripts
- Markdown for documentation
- YAML for configuration
- CSV for help index

## Integration Points

- Works with existing `.agents/skills/` directory
- Compatible with Kimi Skills format
- Can be used alongside other BMAD modules

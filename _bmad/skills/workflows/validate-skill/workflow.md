---
name: validate-skill
description: Validate a skill against BMAD standards for structure, documentation, and functionality.
agent: skill-validator
installed_path: '{project-root}/_bmad/skills/workflows/validate-skill'
---

# Validate Skill Workflow

Validate a skill to ensure it meets BMAD standards before publishing.

## Validation Criteria

### 1. Structure Validation

Check required files and directories:
```
skill-name/
├── SKILL.md          ✓ Required
├── scripts/          ✓ Optional
├── examples/         ✓ Optional
├── references/       ✓ Optional
└── assets/           ✓ Optional
```

**Rules:**
- SKILL.md must exist
- No extraneous files (README.md, CHANGELOG.md, etc.)
- Directory names follow convention

### 2. Frontmatter Validation

Check YAML frontmatter in SKILL.md:

```yaml
---
name: skill-name              ✓ Required: lowercase, hyphens
description: |               ✓ Required: clear, includes triggers
  Description text.
  Use when: triggers.
---
```

**Rules:**
- `name`: lowercase, alphanumeric + hyphens
- `description`: includes "Use when:" or similar trigger phrase
- Valid YAML syntax

### 3. Documentation Validation

Check SKILL.md content sections:

**Required Sections:**
- [ ] `# {Skill Title}` - Clear title
- [ ] `## When to Use` - Trigger conditions
- [ ] `## Quick Start` - Minimal example
- [ ] No placeholder text ("TODO", "FIXME", etc.)

**Optional but Recommended:**
- [ ] `## Detailed Usage` - Complete guide
- [ ] `## Common Issues` - Troubleshooting
- [ ] `## References` - Additional resources

### 4. Scripts Validation (if scripts/ exists)

For each script:

```bash
# 1. Syntax check
node --check script.js

# 2. Run test (if available)
node script.js --test || node script.js --dry-run

# 3. Check for errors
```

**Rules:**
- Valid JavaScript/Node.js syntax
- Handles errors gracefully
- No hardcoded paths or secrets

### 5. Examples Validation (if examples/ exists)

Check examples/usage-examples.md:

- [ ] Examples are runnable
- [ ] Expected outputs documented
- [ ] Common scenarios covered

## Validation Process

### Step 1: Load Skill

Read SKILL.md and parse frontmatter.

### Step 2: Run Checks

Execute validation checklist.

### Step 3: Test Scripts

Run syntax checks and tests.

### Step 4: Generate Report

Output validation results:

```
╔═══════════════════════════════════════╗
║     SKILL VALIDATION REPORT           ║
╠═══════════════════════════════════════╣
║ Skill: {skill-name}                   ║
║ Status: {PASS / FAIL}                 ║
╠═══════════════════════════════════════╣
║ Structure:    ✓ / ✗                   ║
║ Frontmatter:  ✓ / ✗                   ║
║ Content:      ✓ / ✗                   ║
║ Scripts:      ✓ / ✗ / N/A             ║
║ Examples:     ✓ / ✗ / N/A             ║
╠═══════════════════════════════════════╣
║ Issues: {count}                       ║
╚═══════════════════════════════════════╝

## Issues

1. [Severity] {Issue description}
   Fix: {How to fix}

## Recommendations

- {Improvement suggestions}
```

## Fix and Revalidate

If validation fails:

1. Fix reported issues
2. Re-run validation
3. Iterate until PASS

## Output

- Validation report
- List of issues (if any)
- PASS/FAIL status

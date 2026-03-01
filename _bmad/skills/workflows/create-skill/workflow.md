---
name: create-skill
description: Create a new BMAD-compliant skill with standardized structure, documentation, and examples.
agent: skill-dev
installed_path: '{project-root}/_bmad/skills/workflows/create-skill'
---

# Create Skill Workflow

Create a complete, reusable skill following BMAD standards.

## Process Overview

```
1. Gather Requirements
   ↓
2. Design Structure
   ↓
3. Create SKILL.md
   ↓
4. Implement Scripts (if needed)
   ↓
5. Add Examples
   ↓
6. Validate
   ↓
7. Package
```

## Step 1: Gather Requirements

Ask the user:

1. **Skill Purpose**: What problem does this skill solve?
2. **Use Cases**: When should this skill be triggered?
3. **Components Needed**:
   - [ ] Scripts (executable code)
   - [ ] Examples (usage documentation)
   - [ ] References (reference materials)
   - [ ] Assets (static files)

4. **Similar Skills**: Are there existing skills to reference?

## Step 2: Design Structure

Create skill directory:

```bash
mkdir -p .agents/skills/{skill-name}/{scripts,examples,references,assets}
```

## Step 3: Create SKILL.md

Generate SKILL.md with:

```markdown
---
name: {skill-name}
description: |
  {Clear description of what the skill does}.
  Use when: {specific triggers and use cases}.
---

# {Skill Title}

## When to Use

{Detailed description of when this skill should be activated}

## Quick Start

```bash
# Basic usage
{command or code example}
```

## Detailed Usage

### {Use Case 1}

```bash
# Example for use case 1
{code}
```

### {Use Case 2}

```bash
# Example for use case 2
{code}
```

## Common Issues

| Issue | Solution |
|-------|----------|
| {Common issue} | {Solution} |

## References

- {Link to detailed docs}
```

## Step 4: Implement Scripts (if needed)

Create scripts in `scripts/`:

```javascript
#!/usr/bin/env node
/**
 * {Script description}
 */

async function main() {
  // Implementation
}

main().catch(console.error);
```

Test scripts:
```bash
node scripts/script.js --test
```

## Step 5: Add Examples

Create `examples/usage-examples.md`:

```markdown
# {Skill Name} - Usage Examples

## Example 1: {Title}

### Scenario
{Description}

### Code
```javascript
{code example}
```

### Expected Output
```
{output}
```

## Example 2: {Title}
...
```

## Step 6: Validate

Run validation:
```bash
/bmad-skills-validate-skill .agents/skills/{skill-name}
```

## Step 7: Package (Optional)

Package for distribution:
```bash
cd .agents/skills
zip -r {skill-name}.skill {skill-name}
```

## Output

A complete skill at:
```
.agents/skills/{skill-name}/
├── SKILL.md
├── scripts/           (if needed)
├── examples/          (if needed)
├── references/        (if needed)
└── assets/            (if needed)
```

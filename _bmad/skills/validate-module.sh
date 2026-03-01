#!/bin/bash
# Validate BMAD Skills Module Structure

echo "================================"
echo "BMAD Skills Module Validation"
echo "================================"
echo

MODULE_DIR="$(dirname "$0")"
ERRORS=0

check_file() {
    if [ -f "$1" ]; then
        echo "✓ $1"
    else
        echo "✗ $1 (MISSING)"
        ERRORS=$((ERRORS + 1))
    fi
}

check_dir() {
    if [ -d "$1" ]; then
        echo "✓ $1/"
    else
        echo "✗ $1/ (MISSING)"
        ERRORS=$((ERRORS + 1))
    fi
}

echo "Checking required files..."
check_file "$MODULE_DIR/config.yaml"
check_file "$MODULE_DIR/README.md"
check_file "$MODULE_DIR/module-help.csv"
check_file "$MODULE_DIR/TODO.md"

echo
echo "Checking agents..."
check_file "$MODULE_DIR/agents/skill-dev.md"
check_file "$MODULE_DIR/agents/skill-validator.md"

echo
echo "Checking workflows..."
check_dir "$MODULE_DIR/workflows/create-skill"
check_file "$MODULE_DIR/workflows/create-skill/workflow.md"
check_dir "$MODULE_DIR/workflows/validate-skill"
check_file "$MODULE_DIR/workflows/validate-skill/workflow.md"

echo
echo "Checking templates..."
check_file "$MODULE_DIR/templates/skill-template.md"

echo
echo "================================"
if [ $ERRORS -eq 0 ]; then
    echo "✅ Module validation PASSED"
    echo "================================"
    exit 0
else
    echo "❌ Module validation FAILED"
    echo "   $ERRORS errors found"
    echo "================================"
    exit 1
fi

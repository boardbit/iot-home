# Chrome DevTools MCP Usage Examples

This document provides detailed examples of using the Chrome DevTools MCP Skill.

---

## Example 1: Debugging a Style Not Applying

**Scenario**: A card component's background color is not showing as expected.

### Step-by-Step

```bash
# 1. Start Chrome with remote debugging
/Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \
  --remote-debugging-port=9223 \
  --user-data-dir=/tmp/chrome-devtools \
  http://localhost:5173

# 2. Debug the card element
node scripts/debug-element.js http://localhost:5173 ".card"
```

### Expected Output

```
📦 Element Info
──────────────────────────────────────────────────
  Tag:     DIV
  ID:      (none)
  Classes: card bg-white rounded-lg shadow

📐 Dimensions
──────────────────────────────────────────────────
  Width:  300.00px
  Height: 200.00px
  Position: (100.00, 150.00)

🎨 Key Styles
──────────────────────────────────────────────────
  display: block
  position: relative
  visibility: visible
  opacity: 1
  backgroundColor: rgba(0, 0, 0, 0)  ← Transparent!
  color: rgb(51, 51, 51)

🔍 Common Issues Check
──────────────────────────────────────────────────
  ⚠️  backgroundColor is transparent - style may not be applied
```

### Solution

The `backgroundColor` is transparent (`rgba(0, 0, 0, 0)`), indicating the CSS class might not be properly loaded. Check:
1. Tailwind CSS build
2. Class name spelling
3. CSS specificity issues

---

## Example 2: Analyzing Layout Misalignment

**Scenario**: Two elements that should be side-by-side are stacked vertically.

### Step-by-Step

```bash
# Debug the parent container
node scripts/debug-element.js http://localhost:5173 ".flex-container"

# Debug the child elements
node scripts/debug-element.js http://localhost:5173 ".flex-item"
```

### Analysis

Check the `display` property in Key Styles:
- Expected: `display: flex`
- If showing `display: block`, the flexbox is not applied

### Common Causes

1. Missing `flex` or `flex-row` class
2. Typo in class name
3. CSS not loaded

### Fix

```html
<!-- Before -->
<div class="container">
  <div class="item">A</div>
  <div class="item">B</div>
</div>

<!-- After -->
<div class="flex flex-row container">
  <div class="item">A</div>
  <div class="item">B</div>
</div>
```

---

## Example 3: Responsive Design Debugging

**Scenario**: A component looks wrong on mobile viewport.

### Step-by-Step

```bash
# 1. Use puppeteer to capture at mobile size
node ../puppeteer-screenshot/scripts/puppeteer.js \
  http://localhost:5173 \
  /tmp/mobile-view.png \
  375x667

# 2. Identify the problematic element from screenshot
# 3. Debug that specific element
node scripts/debug-element.js http://localhost:5173 ".responsive-card"
```

### Key Metrics to Check

| Property | Desktop | Mobile | Issue |
|----------|---------|--------|-------|
| width | 400px | 400px | Should be 100% |
| min-width | 400px | 400px | Prevents shrinking |

### Fix

```css
/* Add responsive breakpoints */
.responsive-card {
  width: 100%;
  max-width: 400px;
}

@media (max-width: 640px) {
  .responsive-card {
    max-width: 100%;
  }
}
```

---

## Example 4: CSS Performance Analysis

**Scenario**: Page is slow to render, suspect CSS issues.

### Check for Performance Issues

```javascript
// In browser console or via CDP
const elements = document.querySelectorAll('*');
let slowSelectors = [];

elements.forEach(el => {
  const styles = window.getComputedStyle(el);
  
  // Check for expensive properties
  if (styles.boxShadow !== 'none') {
    slowSelectors.push({
      element: el.tagName + (el.className ? '.' + el.className : ''),
      issue: 'box-shadow causes repaints'
    });
  }
  
  if (styles.filter !== 'none') {
    slowSelectors.push({
      element: el.tagName + (el.className ? '.' + el.className : ''),
      issue: 'filter causes GPU layer'
    });
  }
});

console.table(slowSelectors);
```

### Optimization Tips

| Property | Impact | Solution |
|----------|--------|----------|
| box-shadow | Repaint on scroll | Use sparingly on fixed elements |
| filter: blur() | GPU intensive | Reduce blur radius |
| position: fixed | Layer promotion | Use `will-change` carefully |
| large border-radius | Clip cost | Keep under 50% |

---

## Example 5: Integration with Puppeteer Screenshot

**Complete workflow for debugging visual issues:**

```bash
#!/bin/bash
# debug-workflow.sh

URL="http://localhost:5173"
SELECTOR=".problematic-element"
OUTPUT_DIR="/tmp/debug"

mkdir -p $OUTPUT_DIR

echo "Step 1: Capture initial state..."
node ../puppeteer-screenshot/scripts/puppeteer.js \
  $URL \
  $OUTPUT_DIR/before.png

echo "Step 2: Debug element..."
node scripts/debug-element.js $URL "$SELECTOR" \
  > $OUTPUT_DIR/debug-info.txt

echo "Step 3: Analyze and fix..."
# (Make code changes here)

echo "Step 4: Capture after fix..."
node ../puppeteer-screenshot/scripts/puppeteer.js \
  $URL \
  $OUTPUT_DIR/after.png

echo "Done! Compare:"
echo "  Before: $OUTPUT_DIR/before.png"
echo "  After:  $OUTPUT_DIR/after.png"
echo "  Debug:  $OUTPUT_DIR/debug-info.txt"
```

### Output Comparison

```
Output/
├── before.png          # Initial visual state
├── after.png           # Fixed visual state  
├── debug-info.txt      # Computed styles
└── diff.png            # Visual diff (optional)
```

---

## Quick Reference

### Common Debug Commands

```bash
# Find element by class
node scripts/debug-element.js <url> ".class-name"

# Find element by ID
node scripts/debug-element.js <url> "#element-id"

# Find nested element
node scripts/debug-element.js <url> ".parent .child"

# Debug the body itself
node scripts/debug-element.js <url> "body"
```

### Chrome Launch Flags

```bash
# macOS
/Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \
  --remote-debugging-port=9223 \
  --user-data-dir=/tmp/chrome-devtools \
  --no-first-run \
  --no-default-browser-check

# Linux
google-chrome \
  --remote-debugging-port=9223 \
  --user-data-dir=/tmp/chrome-devtools
```

### Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection refused | Chrome not running with `--remote-debugging-port` |
| Element not found | Check selector, ensure page is loaded |
| Stale element | Page navigated, reconnect and retry |
| Styles not showing | Wait for CSS to load, check network tab |

---

## See Also

- [Chrome DevTools Protocol Docs](https://chromedevtools.github.io/devtools-protocol/)
- [Puppeteer Documentation](https://pptr.dev/)
- [CSS Tricks - Debugging CSS](https://css-tricks.com/debugging-css/)

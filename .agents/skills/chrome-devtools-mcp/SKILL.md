---
name: chrome-devtools-mcp
description: |
  Debug and fix frontend UI issues using Chrome DevTools MCP.
  Use when analyzing and fixing frontend bugs, checking element styles,
  debugging layout issues, inspecting computed styles, or diagnosing
  CSS/styling problems in web applications.
---

# Chrome DevTools MCP Skill

Use this skill to debug and fix frontend UI issues by leveraging Chrome DevTools MCP capabilities.

## When to Use

- Analyzing frontend layout/styling issues
- Debugging CSS problems
- Inspecting element computed styles
- Checking responsive design issues
- Diagnosing visual bugs
- Verifying DOM structure

## Prerequisites

Ensure Chrome DevTools MCP server is running. Check with:

```bash
# Check if MCP server is available
curl -s http://localhost:9223/json/version 2>/dev/null || echo "MCP not running"
```

## Quick Start

### 1. Launch Chrome with Remote Debugging

```bash
# macOS
/Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \
  --remote-debugging-port=9223 \
  --user-data-dir=/tmp/chrome-devtools

# Linux
google-chrome --remote-debugging-port=9223 --user-data-dir=/tmp/chrome-devtools
```

### 2. Debug Element

```bash
node ./scripts/debug-element.js http://localhost:5173 ".problematic-class"
```

## Detailed Usage

### Debugging Workflow

#### Step 1: Capture Page State

First, take a screenshot to understand the current visual state:

```bash
# Use puppeteer to capture screenshot
node ./scripts/puppeteer.js
```

#### Step 2: Connect to DevTools MCP

Connect to DevTools MCP and analyze:

```javascript
// Example: Get document styles
const response = await fetch('http://localhost:9223/json');
const pages = await response.json();
const page = pages[0];

// Connect to DevTools Protocol
const ws = new WebSocket(page.webSocketDebuggerUrl);

// Enable CSS and DOM domains
ws.send(JSON.stringify({
  id: 1,
  method: 'CSS.enable'
}));

ws.send(JSON.stringify({
  id: 2,
  method: 'DOM.enable'
}));
```

#### Step 3: Common Debugging Commands

**Get Computed Styles**
```javascript
ws.send(JSON.stringify({
  id: 3,
  method: 'CSS.getComputedStyleForNode',
  params: {
    nodeId: nodeId
  }
}));
```

**Get Matched Styles**
```javascript
ws.send(JSON.stringify({
  id: 4,
  method: 'CSS.getMatchedStylesForNode',
  params: {
    nodeId: nodeId
  }
}));
```

**Query Selector**
```javascript
ws.send(JSON.stringify({
  id: 5,
  method: 'DOM.querySelector',
  params: {
    nodeId: documentNodeId,
    selector: '.problematic-class'
  }
}));
```

### Integration with Fix Process

When a UI bug is reported:

1. **Screenshot Analysis** (puppeteer-screenshot skill)
   - Capture current state
   - Identify visual anomalies

2. **DevTools Inspection** (this skill)
   - Connect to page via MCP
   - Inspect problematic elements
   - Check computed styles
   - Identify CSS conflicts

3. **Apply Fix**
   - Modify source code based on findings
   - Verify fix with new screenshot

## Common Issues and Solutions

| Issue | DevTools Check | Solution |
|-------|---------------|----------|
| Element not visible | `CSS.getComputedStyleForNode` - check `display`, `visibility`, `opacity` | Fix CSS display properties |
| Misaligned elements | `DOM.getBoxModel` - check box model | Adjust margin/padding |
| Wrong colors | `CSS.getComputedStyleForNode` - check `background-color`, `color` | Fix color values |
| Layout breaks | Check parent container styles | Fix flex/grid properties |

## Detailed Examples

See `examples/usage-examples.md` for complete examples:

- Example 1: Debugging style not applying
- Example 2: Analyzing layout misalignment
- Example 3: Responsive design debugging
- Example 4: CSS performance analysis
- Example 5: Integration with puppeteer-screenshot

## References

- [Chrome DevTools Protocol Viewer](https://chromedevtools.github.io/devtools-protocol/)
- [Puppeteer Documentation](https://pptr.dev/)

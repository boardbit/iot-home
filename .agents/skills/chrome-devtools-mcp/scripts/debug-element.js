#!/usr/bin/env node

/**
 * Debug Element Script
 * 
 * Uses Chrome DevTools Protocol to inspect element styles and box model.
 * 
 * Usage:
 *   node debug-element.js <url> <selector>
 * 
 * Example:
 *   node debug-element.js http://localhost:5173 ".card-component"
 */

const puppeteer = require('puppeteer-core');

const DEVTOOLS_PORT = 9223;

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    console.error('Usage: node debug-element.js <url> <selector>');
    console.error('Example: node debug-element.js http://localhost:5173 ".problematic-class"');
    process.exit(1);
  }
  
  const [url, selector] = args;
  
  console.log(`🔍 Debugging element: ${selector}`);
  console.log(`🌐 URL: ${url}`);
  console.log('');
  
  try {
    // Connect to existing Chrome instance
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${DEVTOOLS_PORT}`,
      defaultViewport: null
    });
    
    // Get all pages
    const pages = await browser.pages();
    let page = pages.find(p => p.url().includes(new URL(url).host));
    
    // If not found, navigate to URL
    if (!page) {
      page = await browser.newPage();
      await page.goto(url, { waitUntil: 'networkidle0' });
    }
    
    // Find element
    const element = await page.$(selector);
    
    if (!element) {
      console.error(`❌ Element not found: ${selector}`);
      await browser.disconnect();
      process.exit(1);
    }
    
    // Get element info
    const elementInfo = await element.evaluate(el => {
      const computed = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      
      return {
        tagName: el.tagName,
        id: el.id,
        className: el.className,
        dimensions: {
          width: rect.width,
          height: rect.height,
          x: rect.x,
          y: rect.y
        },
        boxModel: {
          marginTop: computed.marginTop,
          marginRight: computed.marginRight,
          marginBottom: computed.marginBottom,
          marginLeft: computed.marginLeft,
          borderTop: computed.borderTopWidth,
          borderRight: computed.borderRightWidth,
          borderBottom: computed.borderBottomWidth,
          borderLeft: computed.borderLeftWidth,
          paddingTop: computed.paddingTop,
          paddingRight: computed.paddingRight,
          paddingBottom: computed.paddingBottom,
          paddingLeft: computed.paddingLeft
        },
        keyStyles: {
          display: computed.display,
          position: computed.position,
          visibility: computed.visibility,
          opacity: computed.opacity,
          backgroundColor: computed.backgroundColor,
          color: computed.color,
          fontSize: computed.fontSize,
          zIndex: computed.zIndex
        }
      };
    });
    
    // Print results
    console.log('📦 Element Info');
    console.log('─'.repeat(50));
    console.log(`  Tag:     ${elementInfo.tagName}`);
    console.log(`  ID:      ${elementInfo.id || '(none)'}`);
    console.log(`  Classes: ${elementInfo.className || '(none)'}`);
    console.log('');
    
    console.log('📐 Dimensions');
    console.log('─'.repeat(50));
    console.log(`  Width:  ${elementInfo.dimensions.width.toFixed(2)}px`);
    console.log(`  Height: ${elementInfo.dimensions.height.toFixed(2)}px`);
    console.log(`  Position: (${elementInfo.dimensions.x.toFixed(2)}, ${elementInfo.dimensions.y.toFixed(2)})`);
    console.log('');
    
    console.log('📦 Box Model');
    console.log('─'.repeat(50));
    console.log(`  Margin:  ${elementInfo.boxModel.marginTop} ${elementInfo.boxModel.marginRight} ${elementInfo.boxModel.marginBottom} ${elementInfo.boxModel.marginLeft}`);
    console.log(`  Border:  ${elementInfo.boxModel.borderTop} ${elementInfo.boxModel.borderRight} ${elementInfo.boxModel.borderBottom} ${elementInfo.boxModel.borderLeft}`);
    console.log(`  Padding: ${elementInfo.boxModel.paddingTop} ${elementInfo.boxModel.paddingRight} ${elementInfo.boxModel.paddingBottom} ${elementInfo.boxModel.paddingLeft}`);
    console.log('');
    
    console.log('🎨 Key Styles');
    console.log('─'.repeat(50));
    Object.entries(elementInfo.keyStyles).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });
    console.log('');
    
    // Check for common issues
    console.log('🔍 Common Issues Check');
    console.log('─'.repeat(50));
    
    const issues = [];
    
    if (elementInfo.keyStyles.display === 'none') {
      issues.push('❌ Element is hidden (display: none)');
    }
    if (elementInfo.keyStyles.visibility === 'hidden') {
      issues.push('❌ Element is invisible (visibility: hidden)');
    }
    if (parseFloat(elementInfo.keyStyles.opacity) === 0) {
      issues.push('❌ Element is transparent (opacity: 0)');
    }
    if (elementInfo.dimensions.width === 0 || elementInfo.dimensions.height === 0) {
      issues.push('⚠️  Element has zero dimensions');
    }
    if (elementInfo.boxModel.marginTop === 'auto' || elementInfo.boxModel.marginLeft === 'auto') {
      issues.push('ℹ️  Element uses auto margins (may affect positioning)');
    }
    
    if (issues.length === 0) {
      console.log('  ✅ No obvious issues detected');
    } else {
      issues.forEach(issue => console.log(`  ${issue}`));
    }
    console.log('');
    
    // Highlight element on page
    await element.evaluate(el => {
      el.style.outline = '3px solid red';
      el.style.outlineOffset = '2px';
      setTimeout(() => {
        el.style.outline = '';
        el.style.outlineOffset = '';
      }, 3000);
    });
    
    console.log('✅ Element highlighted in red for 3 seconds');
    
    await browser.disconnect();
    
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    if (error.message.includes('ECONNREFUSED')) {
      console.error(`\n💡 Hint: Make sure Chrome is running with remote debugging:`);
      console.error(`   /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome --remote-debugging-port=9223`);
    }
    process.exit(1);
  }
}

main();

/**
 * 测试登录弹窗功能
 * 使用方法: node scripts/test-login-dialog.cjs
 */

const puppeteer = require('puppeteer-core');
const path = require('path');

async function testLoginDialog() {
  console.log('🧪 开始测试登录弹窗功能...\n');
  
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    // 1. 访问页面
    console.log('1️⃣ 访问数据大屏页面...');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });
    await page.waitForTimeout(3000);
    
    // 截图 - 点击前
    const beforePath = path.join(__dirname, '../docs/screenshot/login-test-before.png');
    await page.screenshot({ path: beforePath });
    console.log(`   ✅ 已截图: beforePath`);
    
    // 2. 查找登录按钮 - 通过文本内容查找
    console.log('\n2️⃣ 查找"管理登录"按钮...');
    
    // 先查看所有按钮
    const buttons = await page.$$eval('button', btns => 
      btns.map((b, i) => ({ index: i, text: b.textContent.trim() }))
    );
    console.log(`   找到 ${buttons.length} 个按钮:`);
    buttons.forEach(b => console.log(`     - [${b.index}] "${b.text}"`));
    
    // 找到包含"管理登录"的按钮
    const loginButtonIndex = buttons.findIndex(b => b.text.includes('管理登录'));
    
    if (loginButtonIndex === -1) {
      throw new Error('未找到"管理登录"按钮');
    }
    
    console.log(`   ✅ 找到登录按钮 (索引: ${loginButtonIndex})`);
    
    // 3. 点击登录按钮
    console.log('\n3️⃣ 点击"管理登录"按钮...');
    const allButtons = await page.$$('button');
    await allButtons[loginButtonIndex].click();
    await page.waitForTimeout(1500);
    
    // 4. 检查弹窗是否出现
    console.log('\n4️⃣ 检查登录弹窗是否出现...');
    
    // 查找各种可能的弹窗标识
    const dialog = await page.$('[role="dialog"]');
    const dialogContent = await page.$('[data-radix-dialog-content]');
    const loginTitle = await page.$eval('h2, [role="dialog"] h2, .dialog-title', el => el.textContent).catch(() => null);
    
    console.log(`   - [role="dialog"] 元素: ${dialog ? '✅ 找到' : '❌ 未找到'}`);
    console.log(`   - [data-radix-dialog-content]: ${dialogContent ? '✅ 找到' : '❌ 未找到'}`);
    console.log(`   - 弹窗标题: ${loginTitle || '❌ 未找到'}`);
    
    // 截图 - 点击后
    const afterPath = path.join(__dirname, '../docs/screenshot/login-test-after.png');
    await page.screenshot({ path: afterPath });
    console.log(`   ✅ 已截图: 点击后状态`);
    
    // 5. 验证弹窗内容
    console.log('\n5️⃣ 验证弹窗内容...');
    
    const inputs = await page.$$eval('input', inputs => 
      inputs.map(i => ({ type: i.type, placeholder: i.placeholder }))
    );
    console.log('   输入框:', inputs);
    
    const hasUsername = inputs.some(i => i.placeholder && i.placeholder.includes('用户名'));
    const hasPassword = inputs.some(i => i.type === 'password');
    
    const dialogButtons = await page.$$eval('[role="dialog"] button, [data-radix-dialog-content] button', btns =>
      btns.map(b => b.textContent.trim())
    );
    console.log('   弹窗按钮:', dialogButtons);
    
    const hasLoginBtn = dialogButtons.some(t => t.includes('登录'));
    const hasCancelBtn = dialogButtons.some(t => t.includes('取消'));
    
    console.log(`   - 用户名输入框: ${hasUsername ? '✅' : '❌'}`);
    console.log(`   - 密码输入框: ${hasPassword ? '✅' : '❌'}`);
    console.log(`   - 登录按钮: ${hasLoginBtn ? '✅' : '❌'}`);
    console.log(`   - 取消按钮: ${hasCancelBtn ? '✅' : '❌'}`);
    
    // 6. 测试取消按钮
    if (hasCancelBtn) {
      console.log('\n6️⃣ 测试取消按钮...');
      const cancelIndex = dialogButtons.findIndex(t => t.includes('取消'));
      const btns = await page.$$('[role="dialog"] button, [data-radix-dialog-content] button');
      await btns[cancelIndex].click();
      await page.waitForTimeout(1000);
      
      const dialogStillOpen = await page.$('[role="dialog"]') !== null;
      console.log(`   - 弹窗状态: ${dialogStillOpen ? '❌ 仍打开' : '✅ 已关闭'}`);
      
      const cancelPath = path.join(__dirname, '../docs/screenshot/login-test-cancel.png');
      await page.screenshot({ path: cancelPath });
      console.log(`   ✅ 已截图: 取消后状态`);
    }
    
    // 总结
    const allTestsPassed = (dialog || dialogContent) && hasUsername && hasPassword && hasLoginBtn && hasCancelBtn;
    
    console.log('\n' + '='.repeat(50));
    if (allTestsPassed) {
      console.log('✅ 所有测试通过！登录弹窗功能正常');
    } else {
      console.log('⚠️ 部分测试未通过，请检查实现');
    }
    console.log('='.repeat(50));
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    try {
      const errorPath = path.join(__dirname, '../docs/screenshot/login-test-error.png');
      await page.screenshot({ path: errorPath });
      console.log(`   错误截图已保存`);
    } catch {}
    process.exit(1);
  } finally {
    await browser.close();
  }
}

testLoginDialog();

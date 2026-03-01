/**
 * 测试登录弹窗功能
 * 使用方法: node scripts/test-login-dialog.js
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
    console.log(`   ✅ 已截图: ${beforePath}`);
    
    // 2. 查找登录按钮
    console.log('\n2️⃣ 查找"管理登录"按钮...');
    const loginButton = await page.$('button:has-text("管理登录")');
    
    if (!loginButton) {
      // 尝试通过其他方式查找
      const buttons = await page.$$('button');
      console.log(`   找到 ${buttons.length} 个按钮`);
      
      for (let i = 0; i < buttons.length; i++) {
        const text = await buttons[i].evaluate(el => el.textContent);
        console.log(`   - 按钮 ${i + 1}: "${text}"`);
      }
      
      // 尝试通过包含"登录"文字查找
      const allButtons = await page.$$eval('button', btns => 
        btns.map(b => ({ text: b.textContent, class: b.className }))
      );
      console.log('   所有按钮:', allButtons);
      
      throw new Error('未找到"管理登录"按钮');
    }
    
    console.log('   ✅ 找到登录按钮');
    
    // 3. 点击登录按钮
    console.log('\n3️⃣ 点击"管理登录"按钮...');
    await loginButton.click();
    await page.waitForTimeout(1000);
    
    // 4. 检查弹窗是否出现
    console.log('\n4️⃣ 检查登录弹窗是否出现...');
    
    // 查找 Dialog 元素
    const dialog = await page.$('[role="dialog"]');
    const dialogContent = await page.$('.dialog-content, [data-state="open"]');
    const loginTitle = await page.$('text=管理员登录');
    
    console.log(`   - Dialog 元素: ${dialog ? '✅ 找到' : '❌ 未找到'}`);
    console.log(`   - Dialog Content: ${dialogContent ? '✅ 找到' : '❌ 未找到'}`);
    console.log(`   - 登录标题: ${loginTitle ? '✅ 找到' : '❌ 未找到'}`);
    
    // 截图 - 点击后
    const afterPath = path.join(__dirname, '../docs/screenshot/login-test-after.png');
    await page.screenshot({ path: afterPath });
    console.log(`   ✅ 已截图: ${afterPath}`);
    
    // 5. 验证弹窗内容
    console.log('\n5️⃣ 验证弹窗内容...');
    const hasUsername = await page.$('input[placeholder="请输入用户名"]') !== null;
    const hasPassword = await page.$('input[type="password"]') !== null;
    const hasLoginBtn = await page.$('button:has-text("登录")') !== null;
    const hasCancelBtn = await page.$('button:has-text("取消")') !== null;
    
    console.log(`   - 用户名输入框: ${hasUsername ? '✅' : '❌'}`);
    console.log(`   - 密码输入框: ${hasPassword ? '✅' : '❌'}`);
    console.log(`   - 登录按钮: ${hasLoginBtn ? '✅' : '❌'}`);
    console.log(`   - 取消按钮: ${hasCancelBtn ? '✅' : '❌'}`);
    
    // 6. 测试输入
    if (hasUsername && hasPassword) {
      console.log('\n6️⃣ 测试输入功能...');
      await page.type('input[placeholder="请输入用户名"]', 'admin');
      await page.type('input[type="password"]', 'password123');
      console.log('   ✅ 已输入测试账号密码');
      
      await page.waitForTimeout(500);
      const inputTestPath = path.join(__dirname, '../docs/screenshot/login-test-input.png');
      await page.screenshot({ path: inputTestPath });
      console.log(`   ✅ 已截图: ${inputTestPath}`);
    }
    
    // 7. 测试取消按钮
    if (hasCancelBtn) {
      console.log('\n7️⃣ 测试取消按钮...');
      await page.click('button:has-text("取消")');
      await page.waitForTimeout(500);
      
      const dialogClosed = await page.$('[role="dialog"]') === null;
      console.log(`   - 弹窗是否关闭: ${dialogClosed ? '✅ 已关闭' : '❌ 未关闭'}`);
      
      const cancelPath = path.join(__dirname, '../docs/screenshot/login-test-cancel.png');
      await page.screenshot({ path: cancelPath });
      console.log(`   ✅ 已截图: ${cancelPath}`);
    }
    
    console.log('\n✅ 测试完成！');
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    const errorPath = path.join(__dirname, '../docs/screenshot/login-test-error.png');
    await page.screenshot({ path: errorPath });
    console.log(`   错误截图: ${errorPath}`);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

testLoginDialog();

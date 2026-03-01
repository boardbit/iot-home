const WebSocket = require('ws');
const http = require('http');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices' },
  { name: 'Device Detail', path: '/devices/TH001' },
  { name: 'Alarms', path: '/alarms' },
  { name: 'History', path: '/history' },
  { name: 'Settings', path: '/settings' },
];

class DevToolsDebugger {
  constructor() {
    this.ws = null;
    this.pageId = null;
    this.requestLog = [];
    this.pageResults = [];
    this.requestId = 1;
  }

  async getPageId() {
    return new Promise((resolve, reject) => {
      http.get('http://localhost:9223/json/list', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          const targets = JSON.parse(data);
          const page = targets.find(t => t.type === 'page' && t.url.includes('localhost:5173'));
          if (page) {
            this.pageId = page.id;
            console.log(`Found page: ${page.title} (${page.url})`);
            resolve(page.id);
          } else {
            reject(new Error('Target page not found'));
          }
        });
      }).on('error', reject);
    });
  }

  connect() {
    return new Promise((resolve, reject) => {
      const wsUrl = `ws://localhost:9223/devtools/page/${this.pageId}`;
      this.ws = new WebSocket(wsUrl);
      
      this.ws.on('open', () => {
        console.log('✅ Connected to DevTools');
        resolve();
      });
      
      this.ws.on('error', reject);
      
      this.ws.on('message', (data) => {
        const msg = JSON.parse(data);
        
        if (msg.method === 'Network.requestWillBeSent') {
          const req = msg.params.request;
          if (req.url.includes('/api/')) {
            this.requestLog.push({
              type: 'request',
              method: req.method,
              url: req.url,
              timestamp: Date.now()
            });
          }
        }
        
        if (msg.method === 'Network.responseReceived') {
          const resp = msg.params.response;
          if (resp.url.includes('/api/')) {
            this.requestLog.push({
              type: 'response',
              status: resp.status,
              url: resp.url,
              timestamp: Date.now()
            });
            const shortUrl = resp.url.replace('http://localhost:3000', '').substring(0, 60);
            const icon = resp.status >= 400 ? '❌' : '✅';
            console.log(`  ${icon} ${resp.status} ${shortUrl}`);
          }
        }
        
        if (msg.method === 'Network.loadingFailed') {
          this.requestLog.push({
            type: 'failed',
            error: msg.params.errorText,
            timestamp: Date.now()
          });
          console.log(`  ❌ FAILED: ${msg.params.errorText}`);
        }
      });
    });
  }

  send(method, params = {}) {
    return new Promise((resolve) => {
      const id = this.requestId++;
      this.ws.send(JSON.stringify({ id, method, params }));
      
      const handler = (data) => {
        const msg = JSON.parse(data);
        if (msg.id === id) {
          this.ws.off('message', handler);
          resolve(msg);
        }
      };
      
      this.ws.on('message', handler);
      setTimeout(() => {
        this.ws.off('message', handler);
        resolve(null);
      }, 5000);
    });
  }

  async enableDomains() {
    console.log('Enabling domains...');
    await this.send('Runtime.enable');
    await this.send('Network.enable');
    await this.send('Page.enable');
    await new Promise(r => setTimeout(r, 1000));
  }

  async simulateLogin() {
    console.log('\n🔐 Simulating Login...');
    
    // Navigate to login page first
    await this.send('Page.navigate', { url: 'http://localhost:5173/login' });
    await new Promise(r => setTimeout(r, 3000));
    
    // Set token in localStorage
    await this.send('Runtime.evaluate', {
      expression: `localStorage.setItem('token', '${TOKEN}'); 'Token set'`,
      awaitPromise: true
    });
    console.log('✅ Token set in localStorage');
    
    // Navigate to dashboard (should be logged in now)
    await this.send('Page.navigate', { url: 'http://localhost:5173/' });
    await new Promise(r => setTimeout(r, 4000));
    console.log('✅ Logged in and on Dashboard');
  }

  async testPage(pageInfo) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`📄 Testing: ${pageInfo.name}`);
    console.log('='.repeat(70));
    
    const startIndex = this.requestLog.length;
    
    // Navigate to page
    await this.send('Page.navigate', { url: `http://localhost:5173${pageInfo.path}` });
    
    // Wait for page load and API calls
    await new Promise(r => setTimeout(r, 5000));
    
    // Get API calls for this page
    const pageRequests = this.requestLog.slice(startIndex);
    const apiCalls = pageRequests.filter(r => r.type === 'request');
    const apiResponses = pageRequests.filter(r => r.type === 'response');
    const failed = pageRequests.filter(r => r.type === 'failed');
    
    console.log(`  Total API calls: ${apiCalls.length}`);
    
    this.pageResults.push({
      page: pageInfo.name,
      path: pageInfo.path,
      calls: apiCalls.length,
      success: apiResponses.filter(r => r.status < 400).length,
      errors: apiResponses.filter(r => r.status >= 400).length + failed.length
    });
  }

  async run() {
    try {
      await this.getPageId();
      await this.connect();
      await this.enableDomains();
      
      // Simulate login first
      await this.simulateLogin();
      
      console.log('\n' + '='.repeat(70));
      console.log('🔍 Starting Page Testing');
      console.log('='.repeat(70));
      
      // Test each page
      for (const page of PAGES) {
        await this.testPage(page);
      }
      
      // Final Summary
      console.log('\n' + '='.repeat(70));
      console.log('📊 FINAL SUMMARY');
      console.log('='.repeat(70));
      
      console.log('\n┌─────────────────────┬──────────┬─────────┬────────┐');
      console.log('│ Page                │ API Calls│ Success │ Errors │');
      console.log('├─────────────────────┼──────────┼─────────┼────────┤');
      
      let totalCalls = 0;
      let totalErrors = 0;
      
      this.pageResults.forEach(r => {
        const icon = r.errors > 0 ? '⚠️' : '✅';
        const name = r.page.padEnd(19);
        const calls = String(r.calls).padStart(8);
        const success = String(r.success).padStart(7);
        const errors = String(r.errors).padStart(6);
        console.log(`│ ${icon} ${name} │ ${calls} │ ${success} │ ${errors} │`);
        totalCalls += r.calls;
        totalErrors += r.errors;
      });
      
      console.log('├─────────────────────┼──────────┼─────────┼────────┤');
      console.log(`│ TOTAL               │ ${String(totalCalls).padStart(8)} │ ${String(totalCalls-totalErrors).padStart(7)} │ ${String(totalErrors).padStart(6)} │`);
      console.log('└─────────────────────┴──────────┴─────────┴────────┘');
      
      console.log(`\n✨ Testing Complete!`);
      
    } catch (err) {
      console.error('❌ Error:', err.message);
      console.error(err.stack);
    } finally {
      if (this.ws) this.ws.close();
    }
  }
}

const debugger_ = new DevToolsDebugger();
debugger_.run();

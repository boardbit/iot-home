const WebSocket = require('ws');
const http = require('http');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const PAGES = [
  { name: 'Dashboard', path: '/', apis: ['/api/v1/dashboard', '/api/v1/devices', '/api/v1/alarms'] },
  { name: 'Devices', path: '/devices', apis: ['/api/v1/devices'] },
  { name: 'Device Detail', path: '/devices/TH001', apis: ['/api/v1/devices/TH001', '/api/v1/devices/TH001/temperatures', '/api/v1/devices/TH001/control'] },
  { name: 'Alarms', path: '/alarms', apis: ['/api/v1/alarms'] },
  { name: 'History', path: '/history', apis: ['/api/v1/telemetry', '/api/v1/devices'] },
  { name: 'Settings', path: '/settings', apis: ['/api/v1/users/me'] },
];

class DevToolsDebugger {
  constructor() {
    this.ws = null;
    this.pageId = null;
    this.requestLog = [];
    this.pageResults = [];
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
      
      this.ws.on('open', resolve);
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
          }
        }
        
        if (msg.method === 'Network.loadingFailed') {
          if (msg.params.requestId) {
            this.requestLog.push({
              type: 'failed',
              error: msg.params.errorText,
              timestamp: Date.now()
            });
          }
        }
      });
    });
  }

  async enableDomains() {
    return new Promise((resolve) => {
      this.ws.send(JSON.stringify({ id: 1, method: 'Runtime.enable' }));
      this.ws.send(JSON.stringify({ id: 2, method: 'Network.enable' }));
      this.ws.send(JSON.stringify({ id: 3, method: 'Page.enable' }));
      setTimeout(resolve, 1000);
    });
  }

  async setTokenAndReload() {
    return new Promise((resolve) => {
      // Set token
      this.ws.send(JSON.stringify({
        id: 10,
        method: 'Runtime.evaluate',
        params: { 
          expression: `localStorage.setItem('token', '${TOKEN}'); 'Token set'`,
          awaitPromise: true
        }
      }));
      
      console.log('✅ Token set in localStorage');
      
      // Reload page to apply token
      setTimeout(() => {
        this.ws.send(JSON.stringify({
          id: 11,
          method: 'Page.reload',
          params: { ignoreCache: true }
        }));
        console.log('🔄 Page reloaded');
        setTimeout(resolve, 3000);
      }, 500);
    });
  }

  async navigateTo(path) {
    return new Promise((resolve) => {
      this.ws.send(JSON.stringify({
        id: 20,
        method: 'Page.navigate',
        params: { url: `http://localhost:5173${path}` }
      }));
      
      setTimeout(() => resolve(), 4000);
    });
  }

  async testPage(pageInfo) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`📄 Page: ${pageInfo.name} (${pageInfo.path})`);
    console.log('='.repeat(70));
    
    // Clear previous logs
    const startIndex = this.requestLog.length;
    
    await this.navigateTo(pageInfo.path);
    
    // Wait for API calls
    await new Promise(r => setTimeout(r, 3000));
    
    // Get page errors from console
    const pageErrors = await new Promise((resolve) => {
      let timeout = setTimeout(() => resolve([]), 2000);
      
      this.ws.once('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.id === 30 && msg.result && msg.result.result) {
          clearTimeout(timeout);
          resolve(msg.result.result.value || []);
        }
      });
      
      this.ws.send(JSON.stringify({
        id: 30,
        method: 'Runtime.evaluate',
        params: {
          expression: `window.__errors || []`,
          returnByValue: true
        }
      }));
    });
    
    // Get API calls for this page
    const pageRequests = this.requestLog.slice(startIndex);
    const apiCalls = pageRequests.filter(r => r.type === 'request');
    const apiResponses = pageRequests.filter(r => r.type === 'response');
    
    console.log(`  API Calls: ${apiCalls.length}`);
    
    apiResponses.forEach(r => {
      const icon = r.status >= 400 ? '❌' : '✅';
      console.log(`    ${icon} ${r.status} ${r.url.replace('http://localhost:3000', '')}`);
    });
    
    if (pageErrors.length > 0) {
      console.log(`  ⚠️  Page Errors: ${pageErrors.length}`);
    }
    
    this.pageResults.push({
      page: pageInfo.name,
      calls: apiCalls.length,
      success: apiResponses.filter(r => r.status < 400).length,
      errors: apiResponses.filter(r => r.status >= 400).length
    });
  }

  async run() {
    try {
      await this.getPageId();
      await this.connect();
      console.log('✅ Connected to DevTools\n');
      
      await this.enableDomains();
      await this.setTokenAndReload();
      
      console.log('\n' + '='.repeat(70));
      console.log('🔍 Starting Page Debugging');
      console.log('='.repeat(70));
      
      for (const page of PAGES) {
        await this.testPage(page);
      }
      
      // Summary
      console.log('\n' + '='.repeat(70));
      console.log('📊 FINAL SUMMARY');
      console.log('='.repeat(70));
      
      console.log('\nPage Results:');
      this.pageResults.forEach(r => {
        const status = r.errors > 0 ? '❌' : '✅';
        console.log(`  ${status} ${r.page}: ${r.calls} calls, ${r.success} success, ${r.errors} errors`);
      });
      
      const totalCalls = this.pageResults.reduce((a, r) => a + r.calls, 0);
      const totalErrors = this.pageResults.reduce((a, r) => a + r.errors, 0);
      
      console.log(`\nTotal API Calls: ${totalCalls}`);
      console.log(`Total Errors: ${totalErrors}`);
      
    } catch (err) {
      console.error('❌ Error:', err.message);
    } finally {
      if (this.ws) this.ws.close();
    }
  }
}

const debugger_ = new DevToolsDebugger();
debugger_.run();

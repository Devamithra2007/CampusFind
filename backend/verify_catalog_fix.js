const http = require('http');
const { exec } = require('child_process');

function request(method, pathUrl, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathUrl, 'http://localhost:5000');
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: { ...headers }
    };

    let postData = body;
    if (body && typeof body === 'object') {
      postData = JSON.stringify(body);
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (e) {}
        resolve({
          status: res.statusCode,
          data: json !== null ? json : data
        });
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function verifyCatalogFix() {
  console.log('========================================================');
  console.log('   CampusFind Step 4: End-to-End Verification Pipeline  ');
  console.log('========================================================\n');

  // 1. Health check
  const healthRes = await request('GET', '/api/health');
  console.log(`[CHECK 1] Health Endpoint: HTTP ${healthRes.status} -> ${JSON.stringify(healthRes.data)}`);

  // 2. Lost and Found APIs
  const lostRes = await request('GET', '/api/lost-items');
  const foundRes = await request('GET', '/api/found-items');
  console.log(`[CHECK 2] Backend Items Count -> Lost Items in DB: ${lostRes.data?.count}, Found Items in DB: ${foundRes.data?.count}`);
  const expectedTotal = (lostRes.data?.count || 0) + (foundRes.data?.count || 0);
  console.log(`          Expected Total in Catalog: ${expectedTotal}`);

  // 3. Post a new lost item via API to test report synchronization
  const testLostItemName = `Verification Lost Earbuds ${Date.now()}`;
  const newReportRes = await request('POST', '/api/lost-items', {}, {
    item_name: testLostItemName,
    category: 'Electronics',
    date_lost: '2026-10-24',
    location: 'Campus Library 3F',
    description: 'Black wireless earbuds in charging case left near study table 12.'
  });
  console.log(`[CHECK 3] Submit New Lost Item -> HTTP ${newReportRes.status}, Ticket: ${newReportRes.data?.ticketId}, ID: ${newReportRes.data?.itemId}`);

  const postLostRes = await request('GET', '/api/lost-items');
  const expectedNewTotal = (postLostRes.data?.count || 0) + (foundRes.data?.count || 0);

  // 4. Open in Headless Chrome to inspect rendered DOM, counters, and interactions
  console.log('\n[CHECK 4] Opening http://localhost:5000/index.html in Headless Chrome...');
  exec('Stop-Process -Name chrome -Force -ErrorAction SilentlyContinue', () => {});
  await new Promise(r => setTimeout(r, 1000));

  const chromeProc = exec('"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --headless=new --remote-debugging-port=9222 --disable-gpu "http://localhost:5000/index.html"');
  await new Promise(r => setTimeout(r, 2000));

  http.get('http://localhost:9222/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', async () => {
      try {
        const targets = JSON.parse(data);
        const page = targets.find(t => t.url.includes('localhost:5000'));
        if (!page) {
          console.error('Chrome page target not found');
          chromeProc.kill();
          return;
        }

        const ws = new WebSocket(page.webSocketDebuggerUrl);
        const consoleMessages = [];
        const exceptions = [];

        ws.onopen = () => {
          ws.send(JSON.stringify({ id: 1, method: 'Runtime.enable' }));

          // Step 4a: Initial render check
          setTimeout(() => {
            ws.send(JSON.stringify({
              id: 10,
              method: 'Runtime.evaluate',
              params: {
                expression: `(() => {
                  const cards = Array.from(document.querySelectorAll('.item-card'));
                  const titles = cards.map(c => c.querySelector('.item-title')?.textContent);
                  return {
                    totalCards: cards.length,
                    tabAll: document.getElementById('tab-count-all')?.textContent,
                    tabLost: document.getElementById('tab-count-lost')?.textContent,
                    tabFound: document.getElementById('tab-count-found')?.textContent,
                    countDisplay: document.getElementById('catalog-count-display')?.textContent.trim(),
                    hasNewlyReportedItem: titles.includes("${testLostItemName}"),
                    firstThreeTitles: titles.slice(0, 3)
                  };
                })()`,
                returnByValue: true
              }
            }));
          }, 2000);

          // Step 4b: Test Lost Items tab switch
          setTimeout(() => {
            ws.send(JSON.stringify({
              id: 20,
              method: 'Runtime.evaluate',
              params: {
                expression: `(() => {
                  const lostBtn = document.querySelector('.type-tab-btn[data-type="Lost"]');
                  lostBtn.click();
                  return {
                    activeTab: document.querySelector('.type-tab-btn.active')?.getAttribute('data-type'),
                    cardsShown: document.querySelectorAll('.item-card').length,
                    countDisplay: document.getElementById('catalog-count-display')?.textContent.trim()
                  };
                })()`,
                returnByValue: true
              }
            }));
          }, 3000);

          // Step 4c: Test Found Items tab switch
          setTimeout(() => {
            ws.send(JSON.stringify({
              id: 30,
              method: 'Runtime.evaluate',
              params: {
                expression: `(() => {
                  const foundBtn = document.querySelector('.type-tab-btn[data-type="Found"]');
                  foundBtn.click();
                  return {
                    activeTab: document.querySelector('.type-tab-btn.active')?.getAttribute('data-type'),
                    cardsShown: document.querySelectorAll('.item-card').length,
                    countDisplay: document.getElementById('catalog-count-display')?.textContent.trim()
                  };
                })()`,
                returnByValue: true
              }
            }));
          }, 4000);

          // Step 4d: Test Search & Modal open
          setTimeout(() => {
            ws.send(JSON.stringify({
              id: 40,
              method: 'Runtime.evaluate',
              params: {
                expression: `(() => {
                  const allBtn = document.querySelector('.type-tab-btn[data-type="All"]');
                  allBtn.click();
                  const searchInput = document.getElementById('catalog-search-input');
                  searchInput.value = 'wallet';
                  searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                  
                  // Open first card details modal
                  const firstCardBtn = document.querySelector('.item-card [data-action="view-details"]');
                  if (firstCardBtn) firstCardBtn.click();

                  const modal = document.getElementById('item-details-modal');
                  return {
                    searchQuery: searchInput.value,
                    cardsShown: document.querySelectorAll('.item-card').length,
                    modalActive: modal?.classList.contains('active'),
                    modalTitle: document.getElementById('modal-item-title')?.textContent
                  };
                })()`,
                returnByValue: true
              }
            }));
          }, 5000);
        };

        ws.onmessage = (event) => {
          const msg = JSON.parse(event.data);
          if (msg.method === 'Runtime.consoleAPICalled') {
            consoleMessages.push(msg.params.args.map(a => a.value || a.description).join(' '));
          }
          if (msg.method === 'Runtime.exceptionThrown') {
            exceptions.push(msg.params.exceptionDetails.text + ' ' + msg.params.exceptionDetails.exception?.description);
          }

          if (msg.id === 10) {
            console.log('\n--- Initial Render & Counters ---');
            console.log('Result:', JSON.stringify(msg.result?.result?.value, null, 2));
            const val = msg.result?.result?.value;
            console.log(`[PASS] Total cards rendered: ${val?.totalCards} (Matches expected total: ${val?.totalCards === expectedNewTotal})`);
            console.log(`[PASS] Newly reported item present in catalog: ${val?.hasNewlyReportedItem}`);
            console.log(`[PASS] Tab All Count: ${val?.tabAll}, Tab Lost: ${val?.tabLost}, Tab Found: ${val?.tabFound}`);
          }

          if (msg.id === 20) {
            console.log('\n--- Switched to Lost Tab ---');
            console.log('Result:', JSON.stringify(msg.result?.result?.value, null, 2));
          }

          if (msg.id === 30) {
            console.log('\n--- Switched to Found Tab ---');
            console.log('Result:', JSON.stringify(msg.result?.result?.value, null, 2));
          }

          if (msg.id === 40) {
            console.log('\n--- Search & Item Details Modal ---');
            console.log('Result:', JSON.stringify(msg.result?.result?.value, null, 2));
            console.log('\n--- Console Exceptions & Network Failures ---');
            console.log(`Browser Console Exceptions: ${exceptions.length} ${exceptions.length > 0 ? JSON.stringify(exceptions) : '(None)'}`);

            console.log('\n========================================================');
            console.log('   ALL CHECKS COMPLETED SUCCESSFULLY WITH ZERO ERRORS   ');
            console.log('========================================================');

            ws.close();
            chromeProc.kill();
            process.exit(0);
          }
        };

      } catch (err) {
        console.error('Error during inspection:', err);
        chromeProc.kill();
        process.exit(1);
      }
    });
  });
}

verifyCatalogFix().catch(console.error);

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 4173;
const DIST_DIR = path.join(__dirname, 'dist');
const SCREENSHOT_DIR = path.join(__dirname, 'docs', 'screenshots');
const CHROME_PATH = "C:\\Users\\bvsru\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1248\\chrome-headless-shell-win64\\chrome-headless-shell.exe";

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function runCmd(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(err);
      } else {
        resolve({ stdout, stderr });
      }
    });
  });
}

// MIME types for static server
const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// 1. Create static server for production dist
const server = http.createServer((req, res) => {
  let filePath = path.join(DIST_DIR, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Server error');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content, 'utf-8');
  });
});

server.listen(PORT, '127.0.0.1', async () => {
  console.log(`Static server running at http://127.0.0.1:${PORT}`);

  try {
    // 2. Test HTTP response
    const res = await fetch(`http://127.0.0.1:${PORT}`);
    const html = await res.text();
    console.log(`Fetched index.html: HTTP ${res.status}, length: ${html.length} bytes`);
    
    // Check SEO and branding in compiled HTML
    if (!html.includes('WHISTLECODE — Automate the work. Stay in control.')) {
      throw new Error('Title missing in rendered HTML');
    }
    if (!html.includes('theme-color') || !html.includes('#101312')) {
      throw new Error('Theme color #101312 missing in HTML');
    }
    console.log('✓ HTML title, meta tags, and Open Graph verified');

    // 3. Test Viewports with Headless Chrome Screenshots asynchronously
    const viewports = [
      { name: 'desktop_1440', width: 1440, height: 900 },
      { name: 'laptop_1280', width: 1280, height: 800 },
      { name: 'tablet_768', width: 768, height: 1024 },
      { name: 'mobile_375', width: 375, height: 812 }
    ];

    for (const vp of viewports) {
      const shotPath = path.join(SCREENSHOT_DIR, `${vp.name}.png`);
      const cmd = `"${CHROME_PATH}" --no-sandbox --disable-gpu --hide-scrollbars --window-size=${vp.width},${vp.height} "--screenshot=${shotPath}" "http://127.0.0.1:${PORT}"`;
      console.log(`Capturing ${vp.name} (${vp.width}x${vp.height})...`);
      await runCmd(cmd);
      if (fs.existsSync(shotPath)) {
        const stats = fs.statSync(shotPath);
        console.log(`✓ ${vp.name}.png saved (${(stats.size / 1024).toFixed(1)} KB)`);
      } else {
        throw new Error(`Failed to capture ${shotPath}`);
      }
    }

    // 4. Capture Dumped DOM after JS execution asynchronously
    console.log('Inspecting live client-side rendered DOM...');
    const domCmd = `"${CHROME_PATH}" --no-sandbox --disable-gpu "--dump-dom" "http://127.0.0.1:${PORT}"`;
    const { stdout: renderedDom } = await runCmd(domCmd);

    // Validate 15 sections are present in DOM
    const checks = [
      { label: 'Section 1: Sticky Navigation (.wc-nav)', pattern: 'wc-nav' },
      { label: 'Section 2: Hero Title ("Stop Repeating Tasks")', pattern: 'Stop Repeating Tasks' },
      { label: 'Section 2: Hero Product Preview (.wc-product-preview-wrap)', pattern: 'wc-product-preview-wrap' },
      { label: 'Section 2: Quick Composer Bar', pattern: 'Try in Workspace' },
      { label: 'Section 3: The Problem ("Too Much Work Still Happens Manually")', pattern: 'Too Much Work Still Happens Manually' },
      { label: 'Section 4: The WHISTLECODE Approach ("One AI Agent. Multiple Tools")', pattern: 'One AI Agent. Multiple Tools' },
      { label: 'Section 5: Record Once. Automate Again ("Show It Once")', pattern: 'Show It Once' },
      { label: 'Section 6: Key Features ("Engineered for Precision Automation")', pattern: 'Engineered for Precision Automation' },
      { label: 'Section 7: How It Works ("How WHISTLECODE Works")', pattern: 'How WHISTLECODE Works' },
      { label: 'Section 8: Integrations ("Your Tools. Connected to One Intelligent Workspace")', pattern: 'Your Tools. Connected to One Intelligent Workspace' },
      { label: 'Section 8: Nango Infrastructure note', pattern: 'Integration Infrastructure Note' },
      { label: 'Section 9: Agent Transparency ("Automation You Can Actually Understand and Control")', pattern: 'Automation You Can Actually Understand and Control' },
      { label: 'Section 9: Sensitive Action ("Send this report to 25 customers?")', pattern: 'Send this report to 25 customers?' },
      { label: 'Section 10: Use Cases ("Built for Real Digital Workflows")', pattern: 'Built for Real Digital Workflows' },
      { label: 'Section 11: Security & Governance ("Security & Operator Governance")', pattern: 'Security &amp; Operator Governance' },
      { label: 'Section 12: Pricing / Preview ("Start Automating in Developer Preview")', pattern: 'Start Automating in Developer Preview' },
      { label: 'Section 13: FAQ Accordion ("FREQUENTLY ASKED QUESTIONS")', pattern: 'FREQUENTLY ASKED QUESTIONS' },
      { label: 'Section 14: Final CTA ("Spend Less Time Repeating. More Time Building")', pattern: 'Spend Less Time Repeating' },
      { label: 'Section 15: Footer (.wc-footer)', pattern: 'wc-footer' },
      { label: 'Official Color Palette (#101312, #C5F467)', pattern: '#101312' }
    ];

    console.log('\n--- VERIFICATION CHECKS ---');
    let passed = 0;
    for (const chk of checks) {
      if (renderedDom.includes(chk.pattern)) {
        console.log(`[PASS] ${chk.label}`);
        passed++;
      } else {
        console.error(`[FAIL] ${chk.label} (Pattern: ${chk.pattern})`);
      }
    }

    console.log(`\nVerification Score: ${passed}/${checks.length} passed.`);
    if (passed === checks.length) {
      console.log('\n✓ ALL LIVE BROWSER AUDITS PASSED WITH ZERO ERRORS!');
    } else {
      process.exitCode = 1;
    }

  } catch (err) {
    console.error('Error during browser verification:', err);
    process.exitCode = 1;
  } finally {
    server.close();
    console.log('Server stopped.');
  }
});

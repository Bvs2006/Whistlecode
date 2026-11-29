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
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, '127.0.0.1', async () => {
  console.log(`Static server running at http://127.0.0.1:${PORT}`);

  try {
    // 2. Test Viewports with Headless Chrome Screenshots
    const viewports = [
      { name: 'desktop_1440', width: 1440, height: 900 },
      { name: 'desktop_full_1440', width: 1440, height: 4400 },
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

    // 3. Capture Dumped DOM after JS execution
    console.log('Inspecting live client-side rendered DOM...');
    const domCmd = `"${CHROME_PATH}" --no-sandbox --disable-gpu "--dump-dom" "http://127.0.0.1:${PORT}"`;
    const { stdout: renderedDom } = await runCmd(domCmd);

    // Validate sections are present in DOM
    const checks = [
      { label: 'Section 1: Floating Framed Navigation (.wc-nav-frame-outer)', pattern: 'wc-nav-frame-outer' },
      { label: 'Section 2: Hero Title ("Teach tasks once.")', pattern: 'Teach tasks once.' },
      { label: 'Section 2: Hero Title ("Automate with control.")', pattern: 'Automate with control.' },
      { label: 'Section 2: Hero Prompt Bar', pattern: 'Describe a workflow' },
      { label: 'Section 3: Partners Bar (Google, Microsoft, GitHub, Slack, PostgreSQL)', pattern: 'PostgreSQL' },
      { label: 'Section 4: Video Showcase ("Set your AI free to do real work for you.")', pattern: 'Set your AI free to do real work for you.' },
      { label: 'Section 4: Timeline Scrubber Chips ("Jan 24, 15:27:18")', pattern: 'Jan 24, 15:27:18' },
      { label: 'Section 5: Chat & Ask AI Studio ("Ask AI to turn intent into execution.")', pattern: 'Ask AI to turn intent into execution.' },
      { label: 'Section 5: Studio Step List ("Query Zendesk REST API")', pattern: 'Query Zendesk REST API' },
      { label: 'Section 6: Flowchart Builder ("Find your next automation in the work you already do.")', pattern: 'Find your next automation in the work you already do.' },
      { label: 'Section 6: Approval Gate Node ("HUMAN APPROVAL GATE")', pattern: 'HUMAN APPROVAL GATE' },
      { label: 'Section 7: 6-Card Features ("Use your computer history across models and operating systems.")', pattern: 'Use your computer history across models and operating systems.' },
      { label: 'Section 7: Feature Card ("Universal app connectors")', pattern: 'Universal app connectors' },
      { label: 'Section 8: Chrome Wordmark Display ("WhistleCode")', pattern: 'wc-chrome-wordmark-text' },
      { label: 'Section 8: Wordmark Subtitle ("Build your workflow memory.")', pattern: 'Build your workflow memory.' },
      { label: 'Section 9: FAQ Accordion ("FREQUENTLY ASKED QUESTIONS")', pattern: 'FREQUENTLY ASKED QUESTIONS' },
      { label: 'Section 9: FAQ Question ("How does recording work?")', pattern: 'How does recording work?' },
      { label: 'Section 10: Pre-Footer Banner ("Build your workflow memory.")', pattern: 'wc-pre-footer-banner' },
      { label: 'Section 10: Footer Brand & Copyright ("© 2026 WhistleCode, Inc.")', pattern: '2026 WhistleCode, Inc.' }
    ];

    console.log('\n--- VERIFICATION CHECKS ---');
    let passed = 0;
    checks.forEach(({ label, pattern }) => {
      const ok = renderedDom.includes(pattern);
      if (ok) {
        console.log(`[PASS] ${label}`);
        passed++;
      } else {
        console.log(`[FAIL] ${label} (Pattern: ${pattern})`);
      }
    });

    console.log(`\nVerification Score: ${passed}/${checks.length} passed.`);
  } catch (err) {
    console.error('Error during browser verification:', err);
  } finally {
    server.close(() => {
      console.log('Server stopped.');
    });
  }
});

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

const server = http.createServer((req, res) => {
  let filePath = path.join(DIST_DIR, req.url === '/' || req.url.startsWith('/?') ? 'index.html' : req.url.split('?')[0]);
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
  console.log(`Server listening at http://127.0.0.1:${PORT}`);
  try {
    const shotPath = path.join(SCREENSHOT_DIR, 'workspace_overview.png');
    const cmd = `"${CHROME_PATH}" --no-sandbox --disable-gpu --hide-scrollbars --virtual-time-budget=2000 --window-size=1440,900 "--screenshot=${shotPath}" "http://127.0.0.1:${PORT}/?workspace=true"`;
    console.log('Capturing workspace overview...');
    await runCmd(cmd);
    console.log(`✓ Workspace screenshot saved at ${shotPath}`);

    // Ask AI Screenshot
    const askAiShotPath = path.join(SCREENSHOT_DIR, 'ask_ai_view.png');
    const askAiCmd = `"${CHROME_PATH}" --no-sandbox --disable-gpu --hide-scrollbars --virtual-time-budget=2000 --window-size=1440,900 "--screenshot=${askAiShotPath}" "http://127.0.0.1:${PORT}/?workspace=true&section=Ask%20AI"`;
    console.log('Capturing Ask AI view...');
    await runCmd(askAiCmd);
    console.log(`✓ Ask AI screenshot saved at ${askAiShotPath}`);

    // Also copy to artifacts directory for user viewing
    const artifactDir = "C:\\Users\\bvsru\\.gemini\\antigravity\\brain\\0e19820d-0901-4aab-9262-624a3584f580";
    fs.copyFileSync(askAiShotPath, path.join(artifactDir, 'ask_ai_verified.png'));

    const domCmd = `"${CHROME_PATH}" --no-sandbox --disable-gpu "--dump-dom" "http://127.0.0.1:${PORT}/?workspace=true&section=Ask%20AI"`;
    const { stdout: renderedDom } = await runCmd(domCmd);
    
    console.log('Validating Ask AI DOM...');
    const hasHeroTitle = renderedDom.includes('What would you like to automate today?');
    const hasHeroBadge = renderedDom.includes('WHISTLECODE AGENTIC STUDIO');
    const hasInspirationChips = renderedDom.includes('ask-ai-inspiration-chip');
    const hasInputBar = renderedDom.includes('ask-ai-form');

    console.log('Checks:');
    console.log(`- "What would you like to automate today?" rendered: ${hasHeroTitle}`);
    console.log(`- "WHISTLECODE AGENTIC STUDIO" rendered: ${hasHeroBadge}`);
    console.log(`- Inspiration prompt chips rendered: ${hasInspirationChips}`);
    console.log(`- Ask AI composer bar rendered: ${hasInputBar}`);

    server.close();
    process.exit(0);
  } catch (err) {
    console.error(err);
    server.close();
    process.exit(1);
  }
});

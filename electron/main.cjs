const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');
const { spawn, execFile } = require('child_process');

const APP_SPECS = {
  design: {
    name: 'Patronus Design',
    exeNames: ['patronusdesign.exe', 'designcraft.exe'],
    programDirs: ['Patronus Design', 'DesignCraft'],
  },
  pdf: {
    name: 'Patronus PDF',
    exeNames: ['patronuspdf.exe', 'pdfcraft.exe', 'printcraft.exe'],
    programDirs: ['Patronus PDF', 'PdfCraft', 'PrintCraft'],
  },
  photo: {
    name: 'Patronus Photo',
    exeNames: ['patronusphoto.exe', 'photocraft.exe'],
    programDirs: ['Patronus Photo', 'PhotoCraft'],
  },
};

const ALLOWED_DOWNLOAD_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
]);

function getPatronusRoot() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  return path.join(localAppData, 'Patronus');
}

function getManifestPath() {
  return path.join(getPatronusRoot(), 'launcher-manifest.json');
}

function readManifest() {
  try {
    const raw = fs.readFileSync(getManifestPath(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeManifest(manifest) {
  const root = getPatronusRoot();
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(getManifestPath(), JSON.stringify(manifest, null, 2), 'utf8');
}

function findExeRecursive(dir, targetNamesLower, depth = 0) {
  if (depth > 4 || !dir || !fs.existsSync(dir)) return null;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    if (entry.isFile() && targetNamesLower.includes(entry.name.toLowerCase())) {
      return path.join(dir, entry.name);
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = findExeRecursive(path.join(dir, entry.name), targetNamesLower, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function locateAppExecutable(appId) {
  const spec = APP_SPECS[appId];
  if (!spec) return null;

  const manifest = readManifest();
  const recorded = manifest[appId];
  if (recorded && typeof recorded.exePath === 'string' && fs.existsSync(recorded.exePath)) {
    return { exePath: recorded.exePath, version: recorded.version || null };
  }

  const candidateRoots = [
    path.join(getPatronusRoot(), appId),
    ...spec.programDirs.map((d) => path.join(getPatronusRoot(), d)),
  ];

  if (process.env.LOCALAPPDATA) {
    for (const d of spec.programDirs) {
      candidateRoots.push(path.join(process.env.LOCALAPPDATA, 'Programs', d));
    }
  }
  if (process.env.ProgramFiles) {
    for (const d of spec.programDirs) {
      candidateRoots.push(path.join(process.env.ProgramFiles, d));
    }
  }

  for (const root of candidateRoots) {
    const exePath = findExeRecursive(root, spec.exeNames);
    if (exePath) {
      return { exePath, version: recorded?.version || 'installed' };
    }
  }

  return null;
}

function assertAllowedDownloadUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid download URL.');
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname)) {
    throw new Error(`Refused download from untrusted host: ${parsed.hostname}`);
  }
  return parsed.toString();
}

function downloadFile(rawUrl, destPath, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 6) {
      reject(new Error('Too many redirects while downloading release asset.'));
      return;
    }

    let safeUrl;
    try {
      safeUrl = assertAllowedDownloadUrl(rawUrl);
    } catch (err) {
      reject(err);
      return;
    }

    const req = https.get(
      safeUrl,
      { headers: { 'User-Agent': 'Patronus-Launcher/0.21.4' } },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, safeUrl).toString();
          downloadFile(nextUrl, destPath, onProgress, redirects + 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`Download failed with HTTP ${res.statusCode}`));
          return;
        }

        const total = Number.parseInt(res.headers['content-length'] || '0', 10) || 0;
        let done = 0;
        const out = fs.createWriteStream(destPath);

        res.on('data', (chunk) => {
          done += chunk.length;
          if (total > 0) {
            onProgress(done / total, `Downloading… ${Math.round((done * 100) / total)}%`);
          } else {
            onProgress(null, 'Downloading…');
          }
        });

        res.pipe(out);
        out.on('finish', () => {
          out.close(() => resolve());
        });
        out.on('error', (err) => {
          out.close(() => reject(err));
        });
      }
    );

    req.on('error', reject);
  });
}

function extractZipWindows(zipPath, destDir) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(destDir, { recursive: true });
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        'Expand-Archive -LiteralPath $env:PATRONUS_ZIP -DestinationPath $env:PATRONUS_DEST -Force',
      ],
      {
        env: {
          ...process.env,
          PATRONUS_ZIP: zipPath,
          PATRONUS_DEST: destDir,
        },
      },
      (err) => {
        if (err) reject(new Error(`Failed to extract archive: ${err.message}`));
        else resolve();
      }
    );
  });
}

function runMsiWindows(msiPath) {
  return new Promise((resolve, reject) => {
    execFile('msiexec.exe', ['/i', msiPath], (err) => {
      if (err) reject(new Error(`Windows installer exited with an error: ${err.message}`));
      else resolve();
    });
  });
}

function resolveWindowIcon() {
  const candidates = [
    path.join(__dirname, '..', 'dist', 'icon.ico'),
    path.join(__dirname, '..', 'public', 'icon.ico'),
    path.join(__dirname, '..', 'dist', 'icon.png'),
    path.join(__dirname, '..', 'public', 'icon.png'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function createWindow() {
  Menu.setApplicationMenu(null);

  const win = new BrowserWindow({
    width: 980,
    height: 700,
    minWidth: 680,
    minHeight: 540,
    title: 'Patronus Creative Suite',
    icon: resolveWindowIcon(),
    backgroundColor: '#090a0d',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
      return { action: 'deny' };
    }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 1280,
        height: 840,
        icon: resolveWindowIcon(),
        autoHideMenuBar: true,
        backgroundColor: '#1b1b1b',
      },
    };
  });

  const devUrl = process.env.PATRONUS_DEV_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

ipcMain.handle('patronus:detect-installed', () => {
  const result = {};
  for (const appId of Object.keys(APP_SPECS)) {
    const found = locateAppExecutable(appId);
    result[appId] = found ? found.version : null;
  }
  return result;
});

ipcMain.handle('patronus:install-app', async (event, payload) => {
  const { appId, url, fileName, version } = payload || {};
  const spec = APP_SPECS[appId];
  if (!spec) throw new Error(`Unknown app id: ${String(appId)}`);
  if (typeof url !== 'string' || typeof fileName !== 'string' || typeof version !== 'string') {
    throw new Error('Missing release package details.');
  }

  const sendProgress = (label, fraction) => {
    event.sender.send('patronus:install-progress', { appId, label, fraction });
  };

  const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const tmpFile = path.join(os.tmpdir(), `patronus-${Date.now()}-${safeName}`);

  try {
    sendProgress('Starting…', null);
    await downloadFile(url, tmpFile, (fraction, label) => sendProgress(label, fraction));

    if (safeName.toLowerCase().endsWith('.zip')) {
      sendProgress('Installing…', null);
      const installDir = path.join(getPatronusRoot(), appId);
      if (fs.existsSync(installDir)) {
        fs.rmSync(installDir, { recursive: true, force: true });
      }
      await extractZipWindows(tmpFile, installDir);
      const exePath = findExeRecursive(installDir, spec.exeNames);
      if (!exePath) {
        throw new Error(`Installed package did not contain ${spec.exeNames[0]}.`);
      }
      const manifest = readManifest();
      manifest[appId] = { version, exePath };
      writeManifest(manifest);
      return { ok: true, version, exePath };
    }

    if (safeName.toLowerCase().endsWith('.msi')) {
      sendProgress('Waiting for the Windows installer…', null);
      await runMsiWindows(tmpFile);
      const located = locateAppExecutable(appId);
      const manifest = readManifest();
      manifest[appId] = { version, exePath: located?.exePath || null };
      writeManifest(manifest);
      return { ok: true, version, exePath: located?.exePath || null };
    }

    throw new Error(`Unsupported package type: ${safeName}`);
  } finally {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // ignore temp cleanup errors
    }
  }
});

ipcMain.handle('patronus:launch-app', (_event, appId) => {
  const spec = APP_SPECS[appId];
  if (!spec) return { ok: false, error: `Unknown app: ${String(appId)}` };

  const located = locateAppExecutable(appId);
  if (!located || !located.exePath || !fs.existsSync(located.exePath)) {
    return {
      ok: false,
      error: `${spec.name} isn't installed on this PC yet. Click Install first.`,
    };
  }

  try {
    const child = spawn(located.exePath, [], {
      cwd: path.dirname(located.exePath),
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
    return { ok: true, exePath: located.exePath };
  } catch (err) {
    return {
      ok: false,
      error: `Couldn't start ${spec.name}: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');
const { spawn, execFile } = require('child_process');

const APP_SPECS = {
  design: {
    name: 'Patronus Design',
    displayNames: ['Patronus Design', 'DesignCraft'],
    exeNames: ['patronusdesign.exe', 'designcraft.exe'],
    macApps: ['Patronus Design.app', 'DesignCraft.app'],
    linuxBins: ['patronusdesign', 'designcraft'],
    programDirs: ['Patronus Design', 'DesignCraft'],
  },
  pdf: {
    name: 'Patronus PDF',
    displayNames: ['Patronus PDF', 'PdfCraft', 'PrintCraft'],
    exeNames: ['patronuspdf.exe', 'pdfcraft.exe', 'printcraft.exe'],
    macApps: ['Patronus PDF.app', 'PdfCraft.app', 'PrintCraft.app'],
    linuxBins: ['patronuspdf', 'pdfcraft', 'printcraft'],
    programDirs: ['Patronus PDF', 'PdfCraft', 'PrintCraft'],
  },
  photo: {
    name: 'Patronus Photo',
    displayNames: ['Patronus Photo', 'PhotoCraft'],
    exeNames: ['patronusphoto.exe', 'photocraft.exe'],
    macApps: ['Patronus Photo.app', 'PhotoCraft.app'],
    linuxBins: ['patronusphoto', 'photocraft'],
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
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(localAppData, 'Patronus');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Patronus');
  }
  return path.join(os.homedir(), '.local', 'share', 'patronus');
}

function getManifestPath() {
  return path.join(getPatronusRoot(), 'launcher-manifest.json');
}

function readJsonSafe(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function readManifest() {
  return readJsonSafe(getManifestPath()) || {};
}

function writeManifest(manifest) {
  const root = getPatronusRoot();
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(getManifestPath(), JSON.stringify(manifest, null, 2), 'utf8');
}

function normalizeVersion(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/^v/i, '');
  const match = trimmed.match(/\d+\.\d+(?:\.\d+)?/);
  return match ? match[0] : null;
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

/**
 * Queries Windows Uninstall registry hives (HKCU + HKLM 64-bit & 32-bit) in a single
 * PowerShell call to detect apps installed via MSI/NSIS prior to this launcher.
 */
function queryWindowsRegistryInstalls() {
  if (process.platform !== 'win32') return Promise.resolve([]);
  return new Promise((resolve) => {
    const script = [
      '$paths = @(',
      '  "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*",',
      '  "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*",',
      '  "HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*"',
      ')',
      '$items = foreach ($p in $paths) {',
      '  Get-ItemProperty -Path $p -ErrorAction SilentlyContinue | Where-Object {',
      '    $_.DisplayName -and ($_.DisplayName -match "Patronus|DesignCraft|PdfCraft|PrintCraft|PhotoCraft")',
      '  } | Select-Object DisplayName, DisplayVersion, InstallLocation, DisplayIcon',
      '}',
      'if ($items) { @($items) | ConvertTo-Json -Compress } else { "[]" }',
    ].join('; ');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { timeout: 6000 },
      (err, stdout) => {
        if (err || !stdout) {
          resolve([]);
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim());
          resolve(Array.isArray(parsed) ? parsed : [parsed]);
        } catch {
          resolve([]);
        }
      }
    );
  });
}

/** Reads the embedded PE ProductVersion/FileVersion from a Windows .exe safely via env var. */
function readWindowsExeVersion(exePath) {
  if (process.platform !== 'win32' || !exePath || !fs.existsSync(exePath)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '$v = (Get-Item -LiteralPath $env:PATRONUS_EXE -ErrorAction SilentlyContinue).VersionInfo; if ($v.ProductVersion) { $v.ProductVersion } elseif ($v.FileVersion) { $v.FileVersion }',
      ],
      {
        timeout: 4000,
        env: { ...process.env, PATRONUS_EXE: exePath },
      },
      (err, stdout) => {
        if (err || !stdout) {
          resolve(null);
          return;
        }
        resolve(normalizeVersion(stdout));
      }
    );
  });
}

/** Reads CFBundleShortVersionString from a macOS .app bundle's Info.plist. */
function readMacAppVersion(appBundlePath) {
  try {
    const plistPath = path.join(appBundlePath, 'Contents', 'Info.plist');
    if (!fs.existsSync(plistPath)) return null;
    const xml = fs.readFileSync(plistPath, 'utf8');
    const match = xml.match(
      /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/i
    );
    return match ? normalizeVersion(match[1]) : null;
  } catch {
    return null;
  }
}

/** Checks for the official Rust patronus-launcher manifest on Windows for prior installs. */
function readLegacyRustLauncherManifest() {
  if (process.platform !== 'win32') return {};
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const roamingAppData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const candidates = [
    path.join(localAppData, 'patronus-launcher', 'manifest.json'),
    path.join(roamingAppData, 'patronus-launcher', 'manifest.json'),
    path.join(localAppData, 'Patronus', 'manifest.json'),
  ];
  for (const p of candidates) {
    const data = readJsonSafe(p);
    if (data && data.apps && typeof data.apps === 'object') {
      return data.apps;
    }
  }
  return {};
}

function buildWindowsCandidateFolders(appId, spec) {
  const folders = [];
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const programRoots = [];
  for (const envKey of ['ProgramW6432', 'ProgramFiles', 'ProgramFiles(x86)']) {
    const val = process.env[envKey];
    if (val && !programRoots.includes(val)) programRoots.push(val);
  }

  // Matches official apps/patronus-launcher/src/locate.rs search order (best first)
  for (const name of spec.programDirs) {
    folders.push(path.join(localAppData, 'Programs', 'Patronus', name));
    folders.push(path.join(localAppData, 'Programs', name));
  }
  folders.push(path.join(localAppData, 'Patronus', appId));
  for (const name of spec.programDirs) {
    folders.push(path.join(localAppData, 'Patronus', name));
  }
  for (const root of programRoots) {
    for (const name of spec.programDirs) {
      folders.push(path.join(root, 'Patronus', name));
      folders.push(path.join(root, name));
    }
  }
  return folders;
}

async function detectAppOnDisk(appId, registryEntries, legacyApps) {
  const spec = APP_SPECS[appId];
  if (!spec) return null;

  const manifest = readManifest();
  const recorded = manifest[appId];

  // 1. macOS .app bundle detection
  if (process.platform === 'darwin') {
    const roots = ['/Applications', path.join(os.homedir(), 'Applications'), getPatronusRoot()];
    for (const root of roots) {
      for (const appName of spec.macApps) {
        const bundle = path.join(root, appName);
        if (fs.existsSync(bundle)) {
          const ver =
            readMacAppVersion(bundle) ||
            normalizeVersion(recorded?.version) ||
            'installed';
          return { exePath: bundle, version: ver, source: 'autodetected' };
        }
      }
    }
    return null;
  }

  // 2. Linux binary detection
  if (process.platform !== 'win32') {
    const roots = [
      path.join(getPatronusRoot(), appId),
      path.join(os.homedir(), '.local', 'bin'),
      '/usr/local/bin',
      '/usr/bin',
      '/opt/patronus',
    ];
    for (const root of roots) {
      for (const binName of spec.linuxBins) {
        const binPath = path.join(root, binName);
        if (fs.existsSync(binPath)) {
          return {
            exePath: binPath,
            version: normalizeVersion(recorded?.version) || 'installed',
            source: 'autodetected',
          };
        }
      }
    }
    return null;
  }

  // 3. Windows detection: Registry Uninstall entries + Manifest + Official locate.rs folders
  const namesLower = spec.displayNames.map((n) => n.toLowerCase());
  const regMatch = registryEntries.find((entry) => {
    const dn = typeof entry?.DisplayName === 'string' ? entry.DisplayName.toLowerCase() : '';
    return namesLower.some((name) => dn === name || dn.startsWith(name));
  });

  const regVersion = normalizeVersion(regMatch?.DisplayVersion);
  let exePath = null;

  // Check recorded manifest path first if still present on disk
  if (recorded && typeof recorded.exePath === 'string' && fs.existsSync(recorded.exePath)) {
    exePath = recorded.exePath;
  }

  // Check Windows Registry InstallLocation / DisplayIcon
  if (!exePath && regMatch) {
    if (typeof regMatch.InstallLocation === 'string' && regMatch.InstallLocation.trim()) {
      const cleaned = regMatch.InstallLocation.trim().replace(/^"|"$/g, '');
      exePath = findExeRecursive(cleaned, spec.exeNames);
    }
    if (!exePath && typeof regMatch.DisplayIcon === 'string' && regMatch.DisplayIcon.trim()) {
      const iconPath = regMatch.DisplayIcon.split(',')[0].trim().replace(/^"|"$/g, '');
      if (iconPath.toLowerCase().endsWith('.exe') && fs.existsSync(iconPath)) {
        exePath = iconPath;
      }
    }
  }

  // Check legacy Rust launcher manifest entries (patronusdesign / patronuspdf / patronusphoto)
  const legacyKey = `patronus${appId}`;
  const legacyEntry = legacyApps[legacyKey];
  if (!exePath && legacyEntry && typeof legacyEntry.location === 'string') {
    const loc = legacyEntry.location;
    if (fs.existsSync(loc)) {
      exePath = fs.statSync(loc).isFile() ? loc : findExeRecursive(loc, spec.exeNames);
    }
  }

  // Search all official MSI + per-user + system-wide + portable folders (locate.rs parity)
  if (!exePath) {
    for (const folder of buildWindowsCandidateFolders(appId, spec)) {
      const found = findExeRecursive(folder, spec.exeNames);
      if (found) {
        exePath = found;
        break;
      }
    }
  }

  if (!exePath && !regMatch) {
    return null;
  }

  const exeVersion = exePath ? await readWindowsExeVersion(exePath) : null;
  const version =
    regVersion ||
    exeVersion ||
    normalizeVersion(legacyEntry?.version) ||
    normalizeVersion(recorded?.version) ||
    'installed';

  if (exePath) {
    manifest[appId] = { version, exePath };
    try {
      writeManifest(manifest);
    } catch {
      // non-fatal if manifest cannot be written
    }
  }

  return {
    exePath,
    version,
    source: regMatch ? 'registry' : 'autodetected',
  };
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
      { headers: { 'User-Agent': 'Patronus-Launcher/0.21.5' } },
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
    if (url.startsWith('https://')) {
      void shell.openExternal(url);
      return { action: 'deny' };
    }
    if (url.startsWith('http://')) {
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

ipcMain.handle('patronus:detect-installed', async () => {
  const registryEntries = await queryWindowsRegistryInstalls();
  const legacyApps = readLegacyRustLauncherManifest();
  const result = {};
  for (const appId of Object.keys(APP_SPECS)) {
    const found = await detectAppOnDisk(appId, registryEntries, legacyApps);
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
      const registryEntries = await queryWindowsRegistryInstalls();
      const legacyApps = readLegacyRustLauncherManifest();
      const located = await detectAppOnDisk(appId, registryEntries, legacyApps);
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

ipcMain.handle('patronus:launch-app', async (_event, appId) => {
  const spec = APP_SPECS[appId];
  if (!spec) return { ok: false, error: `Unknown app: ${String(appId)}` };

  const registryEntries = await queryWindowsRegistryInstalls();
  const legacyApps = readLegacyRustLauncherManifest();
  const located = await detectAppOnDisk(appId, registryEntries, legacyApps);
  if (!located || !located.exePath || !fs.existsSync(located.exePath)) {
    return {
      ok: false,
      error: `${spec.name} isn't installed on this PC yet. Click Install first.`,
    };
  }

  try {
    if (process.platform === 'darwin' && located.exePath.endsWith('.app')) {
      const child = spawn('open', ['-a', located.exePath], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
      return { ok: true, exePath: located.exePath };
    }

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

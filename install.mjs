import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('./', import.meta.url));
const installName = 'HALOFLUX-LocalUsage';
const { values } = parseArgs({
  options: { 'wallpaper-engine': { type: 'string' }, 'prepare-only': { type: 'boolean' } },
});

function executable(directory) {
  return ['wallpaper64.exe', 'wallpaper32.exe'].map(name => path.join(directory, name))
    .find(file => fs.existsSync(file));
}

function steamRegistryPath() {
  try {
    const result = execFileSync('reg.exe', ['query', String.raw`HKCU\Software\Valve\Steam`, '/v', 'SteamPath'], {
      windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    });
    return result.match(/SteamPath\s+REG_SZ\s+([^\r\n]+)/i)?.[1].trim();
  } catch {
    return undefined;
  }
}

function findWallpaperEngine() {
  if (values['wallpaper-engine']) return path.resolve(values['wallpaper-engine']);
  const steam = [steamRegistryPath(), process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Steam')];
  const libraries = new Set(steam.filter(Boolean));
  for (const folder of [...libraries]) {
    const vdf = path.join(folder, 'steamapps', 'libraryfolders.vdf');
    if (!fs.existsSync(vdf)) continue;
    for (const match of fs.readFileSync(vdf, 'utf8').matchAll(/"path"\s+"([^"]+)"/g)) {
      libraries.add(match[1].replace(/\\\\/g, '\\'));
    }
  }
  for (const folder of libraries) {
    const install = path.join(folder, 'steamapps', 'common', 'wallpaper_engine');
    if (executable(install)) return install;
  }
  throw new Error('Wallpaper Engine installation not found. Start it from Steam or use the manual path in the README.');
}

function prepareProject(install) {
  const parent = path.join(install, 'projects', 'myprojects');
  const destination = path.join(parent, installName);
  const marker = path.join(destination, 'haloflux-install.json');
  if (fs.existsSync(destination)) {
    if (!fs.existsSync(marker)) throw new Error('A different project already uses ' + destination);
    return {
      destination,
      endpoint: JSON.parse(fs.readFileSync(marker, 'utf8')).endpoint,
    };
  }

  const port = Number(process.env.HALOFLUX_PACKAGE_PORT || 17426);
  if (!Number.isSafeInteger(port) || port < 1024 || port > 65533) throw new Error('Invalid local port');
  const key = randomBytes(16).toString('hex');
  const endpoint = `http://127.0.0.1:${port}/api/haloflux/${key}`;
  const temporary = path.join(parent, `.${installName}-${key}.tmp`);
  fs.mkdirSync(parent, { recursive: true });
  fs.cpSync(path.join(root, 'wallpaper'), temporary, { recursive: true, errorOnExist: true });
  for (const name of ['project.json', 'magpie-hud.js', 'wp.js', 'native-telemetry.mjs']) {
    const target = path.join(temporary, name);
    const contents = fs.readFileSync(target, 'utf8');
    fs.writeFileSync(target, contents.replaceAll('HALOFLUX_INSTALL_KEY', key)
      .replaceAll('HALOFLUX_INSTALL_PORT', String(port))
      .replaceAll('HALOFLUX_INSTALL_INSIGHTS_PORT', String(port + 1)), 'utf8');
  }
  fs.cpSync(path.join(root, 'node-runtime'), path.join(temporary, 'node-runtime'), { recursive: true });
  fs.copyFileSync(path.join(root, 'Start Collector.cmd'), path.join(temporary, 'Start Collector.cmd'));
  fs.writeFileSync(path.join(temporary, 'haloflux-install.json'), JSON.stringify({ endpoint }), 'utf8');
  fs.renameSync(temporary, destination);
  return { destination, endpoint };
}

async function responds(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
    return response.ok && (await response.json()).ok === true;
  } catch {
    return false;
  }
}

try {
  if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('Windows x64 is required.');
  const install = findWallpaperEngine();
  const main = executable(install);
  if (!main) throw new Error('Wallpaper Engine executable not found in ' + install);
  const { destination, endpoint } = prepareProject(install);
  console.log('Project: ' + destination);
  if (!values['prepare-only']) {
    if (!(await responds(endpoint))) {
      const node = path.join(destination, 'node-runtime', 'node.exe');
      const child = spawn(node, ['native-telemetry.mjs'], {
        cwd: destination, windowsHide: true, detached: true, stdio: 'ignore',
      });
      child.unref();
      for (let i = 0; i < 12 && !(await responds(endpoint)); i++) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      if (!(await responds(endpoint))) throw new Error('Collector did not start. Check ports 17426 and 17427.');
    }
    const child = spawn(main, ['-control', 'openWallpaper', '-file', path.join(destination, 'project.json')], {
      cwd: install, windowsHide: true, detached: true, stdio: 'ignore',
    });
    child.unref();
    console.log('Collector is running. If needed, select HALOFLUX in Wallpaper Engine > Installed.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

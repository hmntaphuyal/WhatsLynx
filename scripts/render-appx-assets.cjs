const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

app.commandLine.appendSwitch('force-device-scale-factor', '1');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function makeJobs() {
  const targetSizes = [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256];
  const jobs = [];

  // Taskbar / Start / search / app list icon. Full-bleed (no extra padding)
  // so Windows does not shrink it into a plate.
  for (const size of targetSizes) {
    for (const suffix of ['', '_altform-unplated', '_altform-lightunplated']) {
      jobs.push({
        name: `Square44x44Logo.targetsize-${size}${suffix}.png`,
        width: size,
        height: size,
        paddingRatio: 0
      });
    }
  }

  const lightThemeSuffix = '_altform-colorful_theme-light';

  // Scale assets. Keep Square44x44Logo full-bleed for visual consistency with
  // the targetsize taskbar assets. Windows 10 also requests a light-theme
  // variant for Start/search; without it, Windows can add a contrast plate.
  for (const [scale, px] of [[100, 44], [125, 55], [150, 66], [200, 88], [400, 176]]) {
    jobs.push({ name: `Square44x44Logo.scale-${scale}.png`, width: px, height: px, paddingRatio: 0 });
    jobs.push({
      name: `Square44x44Logo.scale-${scale}${lightThemeSuffix}.png`,
      width: px,
      height: px,
      paddingRatio: 0
    });
  }
  jobs.push({ name: 'Square44x44Logo.png', width: 44, height: 44, paddingRatio: 0 });

  // Package logo: used by the App Installer dialog, Installed apps, and Store.
  // Full-bleed squircle so it fills the surface cleanly without a dark plate.
  const storeLogoPad = 0;
  for (const [scale, px] of [[100, 50], [125, 63], [150, 75], [200, 100], [400, 200]]) {
    jobs.push({ name: `StoreLogo.scale-${scale}.png`, width: px, height: px, paddingRatio: storeLogoPad });
    jobs.push({
      name: `StoreLogo.scale-${scale}${lightThemeSuffix}.png`,
      width: px,
      height: px,
      paddingRatio: storeLogoPad
    });
  }
  jobs.push({ name: 'StoreLogo.png', width: 50, height: 50, paddingRatio: storeLogoPad });
  for (const [scale, px] of [[100, 24], [125, 30], [150, 36], [200, 48], [400, 96]]) {
    jobs.push({ name: `BadgeLogo.scale-${scale}.png`, width: px, height: px, paddingRatio: 0 });
  }
  jobs.push({ name: 'BadgeLogo.png', width: 24, height: 24, paddingRatio: 0 });

  // Square tiles are full-bleed so the squircle fills the tile without a
  // centered-icon border; rectangular assets keep comfortable padding.
  const tilePad = 0.12;
  for (const [scale, px] of [[100, 71], [125, 89], [150, 107], [200, 142], [400, 284]]) {
    jobs.push({ name: `SmallTile.scale-${scale}.png`, width: px, height: px, paddingRatio: 0 });
  }
  jobs.push({ name: 'SmallTile.png', width: 71, height: 71, paddingRatio: 0 });

  // Start medium tile: full-bleed so VisualElements.BackgroundColor is not
  // rendered as a dark plate around the wolf.
  for (const [scale, px] of [[100, 150], [125, 188], [150, 225], [200, 300], [400, 600]]) {
    jobs.push({ name: `Square150x150Logo.scale-${scale}.png`, width: px, height: px, paddingRatio: 0 });
    jobs.push({
      name: `Square150x150Logo.scale-${scale}${lightThemeSuffix}.png`,
      width: px,
      height: px,
      paddingRatio: 0
    });
  }
  jobs.push({ name: 'Square150x150Logo.png', width: 150, height: 150, paddingRatio: 0 });

  for (const [scale, [w, h]] of [[100, [310, 150]], [125, [388, 188]], [150, [465, 225]], [200, [620, 300]], [400, [1240, 600]]]) {
    jobs.push({ name: `Wide310x150Logo.scale-${scale}.png`, width: w, height: h, paddingRatio: tilePad });
  }
  jobs.push({ name: 'Wide310x150Logo.png', width: 310, height: 150, paddingRatio: tilePad });

  for (const [scale, px] of [[100, 310], [125, 388], [150, 465], [200, 620], [400, 1240]]) {
    jobs.push({ name: `LargeTile.scale-${scale}.png`, width: px, height: px, paddingRatio: 0 });
  }
  jobs.push({ name: 'LargeTile.png', width: 310, height: 310, paddingRatio: 0 });

  for (const [scale, [w, h]] of [[100, [620, 300]], [125, [775, 375]], [150, [930, 450]], [200, [1240, 600]], [400, [2480, 1200]]]) {
    jobs.push({ name: `SplashScreen.scale-${scale}.png`, width: w, height: h, paddingRatio: tilePad });
  }
  jobs.push({ name: 'SplashScreen.png', width: 620, height: 300, paddingRatio: tilePad });

  return jobs;
}

app.whenReady().then(async () => {
  const scriptIndex = process.argv.findIndex((arg) => arg.endsWith('render-appx-assets.cjs'));
  const [logoPath, outDir] = process.argv.slice(scriptIndex + 1);
  assert(logoPath && outDir, 'Usage: electron render-appx-assets.cjs <logo.png> <outDir>');

  fs.mkdirSync(outDir, { recursive: true });
  const logoDataUrl = `data:image/png;base64,${fs.readFileSync(path.resolve(logoPath)).toString('base64')}`;
  const jobs = makeJobs();

  const win = new BrowserWindow({
    width: 256,
    height: 256,
    show: false,
    transparent: true,
    backgroundColor: '#00000000',
    webPreferences: { offscreen: true }
  });

  try {
    for (const job of jobs) {
      const size = Math.min(job.width, job.height);
      const pad = Math.round(size * job.paddingRatio);
      const inner = Math.max(1, size - pad * 2);
      const left = Math.floor((job.width - inner) / 2);
      const top = Math.floor((job.height - inner) / 2);

      win.setContentSize(job.width, job.height);
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>
        html,body{margin:0;padding:0;width:${job.width}px;height:${job.height}px;background:transparent;overflow:hidden}
        img{position:absolute;left:${left}px;top:${top}px;width:${inner}px;height:${inner}px;display:block}
      </style></head><body><img src="${logoDataUrl}"></body></html>`;
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      await new Promise((resolve) => setTimeout(resolve, 150));

      const image = await win.webContents.capturePage({ x: 0, y: 0, width: job.width, height: job.height });
      fs.writeFileSync(path.join(outDir, job.name), image.toPNG());
      console.log('Generated', job.name);
    }
  } finally {
    win.destroy();
  }

  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});

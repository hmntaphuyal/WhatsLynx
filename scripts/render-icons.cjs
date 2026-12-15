const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

app.commandLine.appendSwitch('force-device-scale-factor', '1');

const scriptIndex = process.argv.findIndex((arg) => arg.endsWith('render-icons.cjs'));
const [logoPath, outDir, ...sizeArgs] = process.argv.slice(scriptIndex + 1);
const sizes = sizeArgs.map(Number).filter((size) => Number.isInteger(size) && size > 0);

app.whenReady().then(async () => {
  if (!logoPath || !outDir || sizes.length === 0) {
    throw new Error('Usage: electron render-icons.cjs <logo.png> <outDir> <size...>');
  }

  fs.mkdirSync(outDir, { recursive: true });
  const logoDataUrl = `data:image/png;base64,${fs.readFileSync(path.resolve(logoPath)).toString('base64')}`;
  const win = new BrowserWindow({
    width: sizes[0],
    height: sizes[0],
    show: false,
    transparent: true,
    backgroundColor: '#00000000',
    webPreferences: { offscreen: true }
  });

  try {
    for (const size of sizes) {
      win.setContentSize(size, size);
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>
        html,body{margin:0;padding:0;background:transparent;overflow:hidden}
        img{display:block;width:${size}px;height:${size}px;object-fit:contain}
      </style></head><body><img src="${logoDataUrl}"></body></html>`;
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      await new Promise((resolve) => setTimeout(resolve, 600));

      const image = await win.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
      const target = path.join(outDir, `${size}x${size}.png`);
      fs.writeFileSync(target, image.toPNG());
      console.log('Generated', target);
    }
  } finally {
    win.destroy();
  }
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});

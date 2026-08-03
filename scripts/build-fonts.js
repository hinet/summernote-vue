import { webfont } from 'webfont';
import fs from 'fs';
import path from 'path';

const webfontConfig = {
  files: 'src/font/icons/*.svg',
  dest: 'public/font/',
  formats: ['ttf', 'eot', 'woff', 'woff2'],
  fontName: 'summernote',
  template: 'src/font/template.scss',
  destTemplate: 'src/styles/summernote/font.scss',
  templateFontName: 'summernote',
  templateClassName: 'note-icon',
  templateFontPath: './font/',
  fixedWidth: false,
  normalize: true,
};

const copyTargets = [
  'src/styles/summernote/font',
  'src/font',
  'demo/public/font',
];

// eslint-disable-next-line
console.log('Building fonts...');

webfont(webfontConfig)
  .then((result) => {
    Object.keys(result).forEach((type) => {
      if (type === 'config' || type === 'usedBuildInTemplate' || type === 'glyphsData') {
        return;
      }

      const content = result[type];
      let file = null;

      if (type !== 'template') {
        file = path.resolve(path.join(webfontConfig.dest, `${webfontConfig.fontName}.${type}`));
      } else {
        file = path.resolve(webfontConfig.destTemplate);
      }
      // eslint-disable-next-line
      console.log('Writing ', file);
      fs.writeFileSync(file, content);
    });

    const fontDir = path.resolve(webfontConfig.dest);
    const fontFiles = fs
      .readdirSync(fontDir)
      .filter((name) => name.startsWith(`${webfontConfig.fontName}.`) && !name.endsWith('.hash'));

    copyTargets.forEach((dir) => {
      const destDir = path.resolve(dir);
      fs.mkdirSync(destDir, { recursive: true });
      fontFiles.forEach((name) => {
        // src/font only needs woff/woff2 for ensureFont import
        if (dir === 'src/font' && !/\.woff2?$/.test(name)) return;
        const from = path.join(fontDir, name);
        const to = path.join(destDir, name);
        fs.copyFileSync(from, to);
        // eslint-disable-next-line
        console.log('Copied ', to);
      });
    });
  })
  .catch((error) => {
    // eslint-disable-next-line
    console.log(error);
    throw error;
  });

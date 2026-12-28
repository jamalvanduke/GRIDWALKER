// `node prepare.mjs web` copies the game into www/.
// `node prepare.mjs native` adds permissions, the version and the icon to the
// Android project that `npx cap add android` generated.
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url), at = p => new URL(p, here);
function change(path, from, to) {
  const text = readFileSync(at(path), 'utf8');
  if (!from.test(text)) throw new Error(`${path}: nothing matches ${from}`);
  writeFileSync(at(path), text.replace(from, to));
}

if (process.argv[2] === 'web') {
  rmSync(at('www'), { recursive: true, force: true });
  for (const item of ['index.html', 'app', 'core']) cpSync(at('../' + item), at('www/' + item), { recursive: true });
  cpSync(at('offline.html'), at('www/offline.html'));
} else {
  const permissions = ['CAMERA', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'ACCESS_NETWORK_STATE', 'VIBRATE']
    .map(p => `    <uses-permission android:name="android.permission.${p}" />\n`).join('');
  // none of these is required: the game also works without camera or GPS
  const features = ['android.hardware.camera', 'android.hardware.location.gps']
    .map(f => `    <uses-feature android:name="${f}" android:required="false" />\n`).join('');
  change('android/app/src/main/AndroidManifest.xml', /<\/manifest>/, permissions + features + '</manifest>');
  const build = Number(process.env.BUILD_NUMBER) || 1;
  change('android/app/build.gradle', /versionCode \d+/, `versionCode ${build}`);
  change('android/app/build.gradle', /versionName "[^"]*"/, `versionName "0.1.${build}"`);
  cpSync(at('res'), at('android/app/src/main/res'), { recursive: true, force: true });
}

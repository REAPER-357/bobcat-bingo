// Safe to re-run.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
const appId = JSON.parse(readFileSync('capacitor.config.json', 'utf8')).appId;
const main = 'android/app/src/main';
const javaDir = `${main}/java/${appId.replaceAll('.', '/')}`;
if (!existsSync(main)) { console.error('No android/ folder. Run: npm run android:add'); process.exit(1); }
mkdirSync(javaDir, { recursive: true });
const write = (file, text) => { if (!existsSync(file) || readFileSync(file, 'utf8') !== text) { writeFileSync(file, text); console.log('patched', file); } };

write(`${javaDir}/BingoLanPlugin.java`, readFileSync('native/android/BingoLanPlugin.java', 'utf8').replace(/^package .*;/m, `package ${appId};`));
write(`${javaDir}/MainActivity.java`, `package ${appId};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BingoLanPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`);

const mf = `${main}/AndroidManifest.xml`;
let m = readFileSync(mf, 'utf8');
for (const p of ['INTERNET', 'ACCESS_NETWORK_STATE']) {
  if (!m.includes(`android.permission.${p}"`)) m = m.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`);
}
if (!m.includes('android.intent.action.TTS_SERVICE')) {
  m = m.replace('</manifest>', '    <queries>\n        <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>\n</manifest>');
}
if (existsSync('www/icon.png')) {
  mkdirSync(`${main}/res/drawable-nodpi`, { recursive: true });
  copyFileSync('www/icon.png', `${main}/res/drawable-nodpi/bobcat_icon.png`);
  m = m.replace(/android:icon="[^"]*"/, 'android:icon="@drawable/bobcat_icon"').replace(/android:roundIcon="[^"]*"/, 'android:roundIcon="@drawable/bobcat_icon"');
} else console.log('Note: put icon.png in www/ to use it as the app icon.');
write(mf, m);
console.log('Android patches done.');

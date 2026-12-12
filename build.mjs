import { Script } from 'node:vm';
import { mkdir, copyFile, rm, readFile, writeFile } from 'node:fs/promises';

const files = [
  'styles.css',
  'chaika-main.png',
  'chaika-point.png'
];

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of files) await copyFile(file, `dist/${file}`);
try { const data=JSON.parse(await readFile('spb-venues.json','utf8')); const kinds=new Set(['bar','pub','nightclub','museum','theatre','cinema','gallery']); data.venues=data.venues.filter(v=>kinds.has(v.kind)); await writeFile('dist/spb-venues.json',JSON.stringify(data)); console.log('Published leisure venues:',data.venues.length); } catch (error) { if(error.code!=='ENOENT') throw error; console.warn('Open-data venue snapshot has not been generated yet.'); }

const index = await readFile('index.html', 'utf8');
const app = await readFile('app.js', 'utf8');
const live = await readFile('supabase-live.js', 'utf8');
const enhancements = await readFile('frontend-enhancements.js', 'utf8');
const safetyShare = await readFile('safety-share-enhancements.js', 'utf8');
const mapStress = await readFile('map-stress-enhancements.js', 'utf8');
const eventChat = await readFile('event-chat-enhancements.js', 'utf8');
const forumAutoconfigRev12 = await readFile('forum-autoconfig-rev12.js', 'utf8');
const mapUiRev10 = await readFile('map-ui-rev10.js', 'utf8');
const basemapCompatRev54 = await readFile('basemap-compat-rev54.js', 'utf8');
const darkShellRev11 = await readFile('dark-shell-rev11.js', 'utf8');
const interactionStabilityRev13 = await readFile('interaction-stability-rev13.js', 'utf8');
const profileActivityRev14 = await readFile('profile-activity-rev14.js', 'utf8');
const safeAreaRev16 = await readFile('safe-area-rev16.js', 'utf8');
const headerLayoutRev17 = await readFile('header-layout-rev17.js', 'utf8');
const supportFeedbackRev18 = await readFile('support-feedback-rev18.js', 'utf8');
const sheetGeolocationRev19 = await readFile('sheet-geolocation-rev19.js', 'utf8');
const sheetLayoutRev20 = await readFile('sheet-layout-rev20.js', 'utf8');
const museumExhibitionsRev21 = await readFile('museum-exhibitions-rev21.js', 'utf8');
const eventVisualsRev25 = await readFile('event-visuals-rev25.js', 'utf8');
const entryPromptResetRev54 = await readFile('entry-prompt-reset-rev54.js', 'utf8');
const userMapPivotRev36 = await readFile('user-map-pivot-rev36.js', 'utf8');
const quickCreateRev37 = await readFile('quick-create-rev37.js', 'utf8');
const mobilePolishRev39 = await readFile('mobile-polish-rev39.js', 'utf8');
const overlaySafeAreaRev40 = await readFile('overlay-safearea-rev40.js', 'utf8');
const webappLockRev41 = await readFile('webapp-lock-rev41.js', 'utf8');
const profileReturnRev42 = await readFile('profile-return-rev42.js', 'utf8');
const partiesRev57 = await readFile('parties-rev57.js', 'utf8');
const russiaRev58 = await readFile('russia-rev58.js', 'utf8');
const dailyRev60 = await readFile('daily-rev60.js', 'utf8');

// Restored 2026-08-21 people-only app. Only basemap appearance changed in rev56.
await writeFile('dist/index.html', index.replace('./app.js?rev=1', './app.js?rev=73').replace('width=device-width, initial-scale=1, viewport-fit=cover','width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'));
await writeFile('dist/app.js', `${app}\n\n${live}\n\n${enhancements}\n\n${safetyShare}\n\n${mapStress}\n\n${eventChat}\n\n${forumAutoconfigRev12}\n\n${mapUiRev10}\n\n${basemapCompatRev54}\n\n${darkShellRev11}\n\n${interactionStabilityRev13}\n\n${profileActivityRev14}\n\n${safeAreaRev16}\n\n${headerLayoutRev17}\n\n${supportFeedbackRev18}\n\n${sheetGeolocationRev19}\n\n${sheetLayoutRev20}\n\n${museumExhibitionsRev21}\n\n${eventVisualsRev25}\n\n${entryPromptResetRev54}\n\n${userMapPivotRev36}\n\n${quickCreateRev37}\n\n${mobilePolishRev39}\n\n${overlaySafeAreaRev40}\n\n${webappLockRev41}\n\n${profileReturnRev42}\n\n${partiesRev57}\n\n${russiaRev58}\n\n${dailyRev60}\n`);
console.log('Prepared CHAIKA production build: Saint Petersburg leisure-only catalogue with venue filters (rev=73).');

new Script(await readFile('dist/app.js', 'utf8'), { filename: 'dist/app.js' });
console.log('CHAIKA bundled JavaScript syntax verified.');

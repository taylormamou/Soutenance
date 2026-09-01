#!/usr/bin/env node
// scripts/uploadLsfVideos.js
//
// Pipeline : lsf-data (webm) -> conversion mp4 (ffmpeg) -> upload Supabase
// Storage -> génère src/utils/signVideoIndex.ts avec les URLs publiques.
//
// PRÉREQUIS :
//   1. git clone --recursive git@github.com:parlr/lsf-data.git
//      cd lsf-data && make install
//   2. ffmpeg installé (brew install ffmpeg / apt install ffmpeg)
//   3. npm install @supabase/supabase-js
//   4. Variables d'env : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//      (clé service_role — PAS l'anon key — uniquement en local, ne jamais
//      commit/exposer cette clé dans l'app)
//   5. Un bucket "lsf-videos" créé en PUBLIC dans Supabase Storage
//
// USAGE :
//   node scripts/uploadLsfVideos.js /chemin/vers/lsf-data bonjour merci oui non bien
//
//   → si le script ne trouve pas les fichiers, lance d'abord :
//     find /chemin/vers/lsf-data -iname "*.webm" | head -5
//   et ajuste la constante VIDEO_BASE_CANDIDATES ci-dessous avec le vrai
//   chemin que tu observes (la structure exacte peut varier selon la
//   version du submodule).

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { createClient } = require('@supabase/supabase-js');

const [, , repoPathArg, ...targetWords] = process.argv;

if (!repoPathArg || targetWords.length === 0) {
  console.error('Usage: node uploadLsfVideos.js <chemin-vers-lsf-data> mot1 mot2 mot3 ...');
  process.exit(1);
}

const REPO_PATH = path.resolve(repoPathArg);
const VOCAB_JSON_CANDIDATES = [
  path.join(REPO_PATH, 'vocabulaire.json'),
  path.join(REPO_PATH, 'data', 'vocabulaire.json'),
];
const VIDEO_BASE_CANDIDATES = [
  path.join(REPO_PATH, 'videos'),
  path.join(REPO_PATH, 'data', 'videos'),
  REPO_PATH,
];

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = 'lsf-videos';

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Définis SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans ton environnement.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function findExistingFile(candidates) {
  return candidates.find(p => fs.existsSync(p));
}

function loadVocabulary() {
  const vocabPath = findExistingFile(VOCAB_JSON_CANDIDATES);
  if (!vocabPath) {
    console.error('❌ vocabulaire.json introuvable. Chemins testés :', VOCAB_JSON_CANDIDATES);
    console.error('   Lance : find', REPO_PATH, '-iname "vocabulaire.json"');
    process.exit(1);
  }
  console.log('📖 Vocabulaire chargé depuis', vocabPath);
  return JSON.parse(fs.readFileSync(vocabPath, 'utf-8'));
}

function resolveVideoPath(relativeVideo) {
  for (const base of VIDEO_BASE_CANDIDATES) {
    const full = path.join(base, relativeVideo);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

function convertToMp4(webmPath, outDir) {
  const outName = path.basename(webmPath, path.extname(webmPath)) + '.mp4';
  const outPath = path.join(outDir, outName);
  console.log(`  🔄 Conversion ${path.basename(webmPath)} → ${outName}`);
  execSync(
    `ffmpeg -y -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart "${outPath}"`,
    { stdio: 'inherit' }
  );
  return outPath;
}

function sanitizeStorageKey(word) {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // retire les accents
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

async function uploadToSupabase(localPath, remoteName) {
  const fileBuffer = fs.readFileSync(localPath);
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(remoteName, fileBuffer, { contentType: 'video/mp4', upsert: true });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(remoteName);
  return data.publicUrl;
}

async function main() {
  const vocabulary = loadVocabulary();
  const tmpDir = path.join(REPO_PATH, '__mp4_tmp__');
  fs.mkdirSync(tmpDir, { recursive: true });

  const index = {};

  for (const word of targetWords) {
    const entry = vocabulary.find(v => v.key?.toLowerCase() === word.toLowerCase());
    if (!entry) {
      console.warn(`⚠️  "${word}" absent du vocabulaire, ignoré.`);
      continue;
    }

    const webmPath = resolveVideoPath(entry.video);
    if (!webmPath) {
      console.warn(`⚠️  Fichier introuvable pour "${word}" (${entry.video}), ignoré.`);
      continue;
    }

    try {
      const mp4Path = convertToMp4(webmPath, tmpDir);
      const remoteName = `${sanitizeStorageKey(word)}.mp4`;
      console.log(`  ☁️  Upload ${remoteName}...`);
      const publicUrl = await uploadToSupabase(mp4Path, remoteName);
      index[word.toLowerCase()] = publicUrl;
      console.log(`  ✅ ${word} -> ${publicUrl}`);
    } catch (e) {
      console.error(`❌ Échec pour "${word}" :`, e.message);
    }
  }

  const outFile = path.join(process.cwd(), 'src', 'utils', 'signVideoIndex.ts');
  const content = `// Généré par scripts/uploadLsfVideos.js — ne pas éditer à la main, relancer le script pour mettre à jour.
export const SIGN_VIDEO_INDEX: Record<string, string> = ${JSON.stringify(index, null, 2)};
`;
  fs.writeFileSync(outFile, content, 'utf-8');
  console.log(`\n📝 ${outFile} mis à jour avec ${Object.keys(index).length} mot(s).`);
}

main().catch(e => {
  console.error('❌ Erreur fatale :', e);
  process.exit(1);
});
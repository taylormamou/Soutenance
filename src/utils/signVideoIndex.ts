// src/utils/signVideoIndex.ts
//
// Généré à partir des uploads confirmés (voir logs du script
// scripts/uploadLsfVideos.js). Si tu relances le script avec d'autres mots,
// il réécrira ce fichier en entier — pas besoin de le modifier à la main
// sauf cas ponctuel comme ici (reconstruction après fichier vidé par erreur).

const BASE = 'https://moytqxqedvxhlcbiegce.supabase.co/storage/v1/object/public/lsf-videos';

export const SIGN_VIDEO_INDEX: Record<string, string> = {
  bonjour: `${BASE}/bonjour.mp4`,
  merci: `${BASE}/merci.mp4`,
  oui: `${BASE}/oui.mp4`,
  bien: `${BASE}/bien.mp4`,
  famille: `${BASE}/famille.mp4`,
  content: `${BASE}/content.mp4`,
  triste: `${BASE}/triste.mp4`,
  manger: `${BASE}/manger.mp4`,
  boire: `${BASE}/boire.mp4`,
  futur: `${BASE}/futur.mp4`,
  montagne: `${BASE}/montagne.mp4`,
  // "non" : absent du vocabulaire parlr, retombe sur la dactylologie
  // "école" : à ajouter une fois relancé (échec accent, voir script corrigé)
};
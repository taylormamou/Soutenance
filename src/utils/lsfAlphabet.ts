// src/utils/lsfAlphabet.ts
//
// Mapping lettre -> image de la configuration manuelle LSF correspondante.
//
// ⚠️ ASSETS À AJOUTER TOI-MÊME :
// Télécharge les 26 images depuis :
// https://drive.google.com/drive/folders/1KiEWwROJaCrhsS_K_WuwzARpcquZ89Ao
// (licence CC BY-NC-SA — Solène Delarue & Hugo Michel, Médiathèques de
// Châlons-en-Champagne — pense à les créditer dans un écran "À propos")
//
// Renomme-les A.png, B.png, ..., Z.png et place-les dans :
// assets/lsf-alphabet/
//
// require() doit être statique en React Native, d'où la table ci-dessous
// (impossible de faire require(`./${letter}.png`) dynamiquement).

export const LSF_LETTER_IMAGES: Record<string, any> = {
    A: require('../../assets/lsf-alphabet/A.png'),
    B: require('../../assets/lsf-alphabet/B.png'),
    C: require('../../assets/lsf-alphabet/C.png'),
    D: require('../../assets/lsf-alphabet/D.png'),
    E: require('../../assets/lsf-alphabet/E.png'),
    F: require('../../assets/lsf-alphabet/F.png'),
    G: require('../../assets/lsf-alphabet/G.png'),
    H: require('../../assets/lsf-alphabet/H.png'),
    I: require('../../assets/lsf-alphabet/I.png'),
    J: require('../../assets/lsf-alphabet/J.png'),
    K: require('../../assets/lsf-alphabet/K.png'),
    L: require('../../assets/lsf-alphabet/L.png'),
    M: require('../../assets/lsf-alphabet/M.png'),
    N: require('../../assets/lsf-alphabet/N.png'),
    O: require('../../assets/lsf-alphabet/O.png'),
    P: require('../../assets/lsf-alphabet/P.png'),
    Q: require('../../assets/lsf-alphabet/Q.png'),
    R: require('../../assets/lsf-alphabet/R.png'),
    S: require('../../assets/lsf-alphabet/S.png'),
    T: require('../../assets/lsf-alphabet/T.png'),
    U: require('../../assets/lsf-alphabet/U.png'),
    V: require('../../assets/lsf-alphabet/V.png'),
    W: require('../../assets/lsf-alphabet/W.png'),
    X: require('../../assets/lsf-alphabet/X.png'),
    Y: require('../../assets/lsf-alphabet/Y.png'),
    Z: require('../../assets/lsf-alphabet/Z.png'),
  };
  
  /** Renvoie l'image pour une lettre (ou null si absente / non alphabétique). */
  export function getLetterImage(letter: string) {
    const key = letter.toUpperCase();
    return LSF_LETTER_IMAGES[key] ?? null;
  }
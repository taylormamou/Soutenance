// src/utils/avatarAssets.ts
//
// URLs des animations Mixamo uploadées dans Supabase Storage (bucket "avatars").

const BASE = 'https://moytqxqedvxhlcbiegce.supabase.co/storage/v1/object/public/avatars';

// FBX du personnage + animation "Idle" intégrée (export Mixamo "With Skin")
export const AVATAR_MODEL_URL = `${BASE}/Idle.fbx`;

// FBX du geste "Waving" (export Mixamo "Without Skin", même personnage que ci-dessus)
export const AVATAR_GESTURE_URL = `${BASE}/Waving.fbx`;
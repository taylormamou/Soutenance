// supabase/functions/detect-object/index.ts
//
// ⚠️ Nom de dossier à vérifier (voir note précédente) — adapte si besoin.
//
// Deux champs par objet — description et définition — que le frontend
// affiche désormais fusionnés en une seule description fluide par objet.
// Le comportement par catégorie (personne / appareil électronique / autre
// objet) reste dans le prompt système, y compris l'interdiction stricte de
// toute caractéristique physique/biométrique pour une personne.
//
// Français forcé explicitement dans le prompt (certains modèles dérivent
// vers l'anglais sur des labels YOLO qui sont souvent en anglais, ex: "person",
// "laptop").
//
// Modèle : qwen/qwen3.6-27b (multimodal actif chez Groq, image envoyée en
// base64).
//
// IMPORTANT : si le JSON renvoyé par le modèle est mal formé, on NE renvoie
// JAMAIS le texte brut au frontend (ça affichait parfois du JSON cassé ou
// des artefacts de formatage à l'écran). À la place, on construit une
// description générique propre en français, objet par objet.
//
// MàJ : descriptions enrichies (2-3 phrases au lieu d'une seule), max_tokens
// augmenté en conséquence, et extraction JSON plus robuste (le modèle ajoute
// parfois du texte autour du bloc JSON malgré la consigne — on extrait le
// premier bloc {...} plutôt que de tomber sur le fallback générique pour rien).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

const FASTAPI_URL = Deno.env.get("FASTAPI_URL") || "http://192.168.1.45:8000/detect";

type ObjectDetail = {
  label: string;
  description: string;
  definition: string;
};

// Description générique de repli si le JSON du modèle est invalide —
// toujours en français, jamais de texte brut/JSON exposé à l'écran.
function fallbackDetail(label: string): ObjectDetail {
  return {
    label,
    description: `Un objet identifié comme "${label}" a été détecté sur l'image.`,
    definition: "",
  };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { image_base64, user_id } = await req.json();

    if (!image_base64) {
      return new Response(
        JSON.stringify({ success: false, error: "image_base64 requis" }),
        { status: 400, headers: CORS }
      );
    }

    // 1. Détection YOLO via FastAPI local (inchangé)
    const yoloResponse = await fetch(FASTAPI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64, user_id: user_id || null }),
    });

    if (!yoloResponse.ok) {
      throw new Error(`FastAPI a retourné ${yoloResponse.status}`);
    }

    const yoloData = await yoloResponse.json();
    const detections: Array<{ label: string; confidence: number }> = yoloData.detections || [];

    // 2. Analyse visuelle détaillée, adaptée à la catégorie de chaque objet
    let aiDescription = "";
    let objectDetails: ObjectDetail[] = [];

    if (detections.length > 0) {
      const uniqueLabels = [...new Set(detections.map((d) => d.label))];
      const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");

      if (GROQ_API_KEY) {
        const labelList = uniqueLabels.join(", ");

        const systemPrompt = `Tu es un expert en analyse visuelle d'objets et de scènes du quotidien, pour une application d'assistance destinée aux personnes sourdes et malentendantes.
Réponds TOUJOURS en français, y compris si les labels fournis sont en anglais (ex: "person", "laptop" → décris en français).

Tu reçois une photo et une liste d'objets déjà détectés dessus par un détecteur automatique (YOLO). Pour CHAQUE objet de la liste, observe attentivement la photo et donne deux champs :
- description : 2 à 3 phrases détaillées et concrètes (jamais une seule phrase vague type "un objet gris a été détecté") — précise ce que tu observes réellement : forme, couleur(s) dominante(s), matière apparente, état (neuf, usé, ouvert, fermé...), position/contexte dans la scène, particularités visibles notables. Adapte le contenu selon la catégorie de l'objet (voir règles ci-dessous).
- definition : 1 à 2 phrases sur les composants ou parties principales visibles de l'objet et leur rôle (pour un objet ou un appareil) — laisse ce champ vide "" pour une personne.

── Si l'objet est une PERSONNE ──
description : 2 à 3 phrases neutres et précises sur les vêtements (couleurs, type de vêtement), la posture exacte (assise, debout, penchée, bras croisés...), l'action en cours (marcher, lire, discuter, taper sur un clavier...) et sa position dans le cadre (premier plan, arrière-plan, à gauche/droite...). UNIQUEMENT ces éléments.
definition : toujours "" (vide).

INTERDICTION STRICTE, sans aucune exception : ne mentionne JAMAIS la couleur de peau, l'âge (même approximatif), l'origine ethnique perçue, le genre, la corpulence, ou toute autre caractéristique physique/biométrique de la personne. Une personne n'est jamais photographiée avec son consentement explicite par ce scan — analyser son apparence physique est hors sujet et interdit, seuls les éléments externes (vêtements, posture, action, position) sont autorisés.

── Si l'objet est un APPAREIL ÉLECTRONIQUE (ordinateur, téléphone, tablette, télévision, console, etc.) ──
description : marque si identifiable, modèle si déductible visuellement, matériau principal, couleur, état apparent (neuf, usé, ouvert, allumé/éteint), éléments visibles à l'écran ou signaux lumineux si présents.
definition : les 2 à 3 parties principales visibles et leur rôle (ex: "Un ordinateur portable est composé d'un écran, d'un clavier et d'un trackpad permettant respectivement l'affichage, la saisie de texte et la navigation du curseur.")

── Pour tout AUTRE objet (meuble, vêtement, ustensile, véhicule, etc.) ──
description : couleur(s) dominante(s), matière, forme générale, fonction probable, état apparent, contexte immédiat (posé sur, à côté de, suspendu...).
definition : les parties principales visibles et leur rôle.

Réponds UNIQUEMENT avec un JSON strict de cette forme exacte, en français, sans texte autour, sans balises markdown, sans commentaire :
{"objects":[{"label":"<reprend EXACTEMENT le label fourni>","description":"...","definition":"..."}]}

Si un objet de la liste n'est pas clairement identifiable sur la photo, décris quand même ce que tu perçois de façon plausible et détaillée — mais garde-le dans le tableau, n'en omets aucun, et n'utilise jamais une phrase vide ou générique.`;

        const userPrompt = `Objets détectés sur cette photo : ${labelList}.
Analyse la photo et donne description + definition pour chacun, dans l'ordre de la liste, en français, en respectant strictement les règles par catégorie (personne / appareil électronique / autre objet) et en donnant des descriptions détaillées (2-3 phrases), pas de simples labels reformulés.`;

        try {
          const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${GROQ_API_KEY}`,
            },
            body: JSON.stringify({
              model: "qwen/qwen3.6-27b",
              messages: [
                { role: "system", content: systemPrompt },
                {
                  role: "user",
                  content: [
                    { type: "text", text: userPrompt },
                    {
                      type: "image_url",
                      image_url: { url: `data:image/jpeg;base64,${image_base64}` },
                    },
                  ],
                },
              ],
              temperature: 0.4,
              // Augmenté (700 → 1200) : les descriptions sont maintenant en
              // 2-3 phrases par champ, avec plusieurs objets ça peut vite
              // dépasser l'ancienne limite et tronquer le JSON.
              max_tokens: 1200,
            }),
          });

          if (groqResponse.ok) {
            const groqData = await groqResponse.json();
            const raw = groqData.choices?.[0]?.message?.content?.trim() ?? "";

            // Extraction robuste : on isole le premier bloc {...} plutôt que
            // de seulement retirer d'éventuelles balises markdown. Si le
            // modèle ajoute un mot de préambule malgré la consigne, l'ancien
            // code faisait échouer JSON.parse et tombait sur le fallback
            // générique pour rien.
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            const cleaned = jsonMatch
              ? jsonMatch[0]
              : raw.replace(/^```json\s*|```$/g, "").trim();

            try {
              const parsed = JSON.parse(cleaned);
              if (Array.isArray(parsed.objects) && parsed.objects.length > 0) {
                objectDetails = parsed.objects;
              } else {
                throw new Error("Format JSON inattendu");
              }
            } catch {
              // JSON invalide malgré la consigne : on NE renvoie jamais le
              // texte brut. On construit un repli propre en français,
              // objet par objet, pour ne rien exposer de superflu à l'écran.
              objectDetails = uniqueLabels.map(fallbackDetail);
            }
          } else {
            objectDetails = uniqueLabels.map(fallbackDetail);
          }
        } catch {
          // Erreur réseau/appel Groq : même repli propre, jamais de JSON
          // ou de trace d'erreur technique affichée à l'utilisateur.
          objectDetails = uniqueLabels.map(fallbackDetail);
        }
      } else {
        // Pas de clé Groq configurée : repli propre également.
        objectDetails = uniqueLabels.map(fallbackDetail);
      }

      // Résumé combiné affiché en haut du panneau, avant la liste détaillée.
      aiDescription = objectDetails
        .map((o) => `${o.label} : ${o.description}`)
        .join(" ");
    }

    return new Response(
      JSON.stringify({
        ...yoloData,
        aiDescription: aiDescription || null,
        objectDetails,
      }),
      { status: 200, headers: CORS }
    );
  } catch (error: any) {
    console.error("Detect Object Error:", error.message);
    return new Response(
      JSON.stringify({ success: false, error: "Erreur lors de la détection d'objets" }),
      { status: 500, headers: CORS }
    );
  }
});
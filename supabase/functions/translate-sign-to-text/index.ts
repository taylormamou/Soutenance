// supabase/functions/translate-sign-to-text/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const body = await req.json();

    // ─── Ce que le frontend DOIT envoyer ───────────────────
    // sign        : string   → le signe détecté, ex: "bonjour", "merci", "A"
    // detections  : array    → (optionnel) liste complète des détections YOLO
    //               ex: [{ label: "bonjour", confidence: 0.92 }, ...]
    // userLevel   : string   → niveau de l'utilisateur
    // ───────────────────────────────────────────────────────
    const {
      sign,
      detections,
      userLevel = "Intermédiaire",
    } = body;

    // Validation : on a besoin d'au moins un signe ou une liste de détections
    if (!sign && (!detections || detections.length === 0)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Paramètre manquant : envoie 'sign' (string) ou 'detections' (array)",
        }),
        { status: 400, headers: CORS }
      );
    }

    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "Clé GROQ non configurée" }),
        { status: 500, headers: CORS }
      );
    }

    // ─── Construire la description des signes ──────────────
    let signesDescription: string;

    if (detections && detections.length > 0) {
      // Plusieurs signes détectés en séquence → on les liste dans l'ordre
      const sorted = [...detections].sort(
        (a: any, b: any) => (b.confidence ?? 0) - (a.confidence ?? 0)
      );
      signesDescription = sorted
        .map((d: any) => `"${d.label}" (confiance: ${Math.round((d.confidence ?? 0) * 100)}%)`)
        .join(", ");
    } else {
      // Un seul signe passé en string
      signesDescription = `"${sign}"`;
    }

    // ─── Prompt ciblé sur les vrais signes reçus ──────────
    const systemPrompt = `Tu es un interprète professionnel en Langue des Signes Française (LSF).
Tu reçois un ou plusieurs signes LSF détectés automatiquement et tu les traduis en une phrase française naturelle et fluide.
Niveau de l'utilisateur : ${userLevel}.

Règles strictes :
- Traduis UNIQUEMENT les signes fournis, ne les invente pas.
- Si le signe est une lettre (A, B, C…), c'est de la dactylologie — intègre-la dans une phrase courte.
- Si le signe est un mot (bonjour, merci, famille…), construis une phrase naturelle autour.
- Si plusieurs signes, construis une phrase qui les relie logiquement dans l'ordre.
- Réponds UNIQUEMENT avec la phrase traduite, sans explication, sans guillemets, sans ponctuation excessive.`;

    const userPrompt = `Signes LSF détectés : ${signesDescription}
Traduis ces signes en une phrase française naturelle et courte.`;

    // ─── Appel Groq ────────────────────────────────────────
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
       
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user",   content: userPrompt   },
        ],
        temperature: 0.3,  // Bas = fidèle aux signes reçus, pas créatif
        max_tokens: 120,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq API ${response.status}: ${err}`);
    }

    const data = await response.json();
    let text = data.choices?.[0]?.message?.content?.trim();

    // Nettoyage : retirer les guillemets si Groq en met malgré tout
    text = text?.replace(/^["«»]|["«»]$/g, "").trim();

    // Fallback seulement si la réponse est vraiment vide
    if (!text || text.length < 3) {
      text = `Signe reconnu : ${sign ?? detections?.[0]?.label ?? "inconnu"}`;
    }

    // Calcul de la confiance à partir des détections si disponibles
    const confidence = detections?.length
      ? detections.reduce((sum: number, d: any) => sum + (d.confidence ?? 0), 0) / detections.length
      : 0.85;

    return new Response(
      JSON.stringify({
        success: true,
        text,
        confidence: Math.round(confidence * 100) / 100,
        sign_used: signesDescription,  // debug : ce que l'IA a reçu
      }),
      { headers: CORS }
    );

  } catch (error: any) {
    console.error("[translate-sign-to-text] Erreur :", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Erreur de reconnaissance" }),
      { status: 500, headers: CORS }
    );
  }
});
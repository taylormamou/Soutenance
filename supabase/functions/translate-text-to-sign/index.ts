// supabase/functions/translate-text-to-sign/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

serve(async (req) => {
  // ✅ CORS preflight — obligatoire pour les appels depuis mobile/browser
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  try {
    const { text, userLevel = "Débutant" } = await req.json();

    if (!text) {
      return new Response(
        JSON.stringify({ success: false, error: "Texte requis" }),
        { status: 400, headers: CORS }
      );
    }

    const apiKey = Deno.env.get("DEEPSEEK_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ success: false, error: "Clé API non configurée" }),
        { status: 500, headers: CORS }
      );
    }

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.7,
        max_tokens: 200,
        messages: [
          {
            role: "system",
            content: `Tu es un expert en Langue des Signes Française (LSF).
Traduis le texte suivant en une version claire et naturelle adaptée à la LSF.
La LSF supprime les articles, auxiliaires et prépositions inutiles.
Structure : Sujet - Objet - Verbe.
Niveau de l'utilisateur : ${userLevel}.
Réponds UNIQUEMENT avec la traduction, sans explication.`,
          },
          { role: "user", content: text },
        ],
      }),
    });

    const data = await response.json();
    const translatedText = data.choices?.[0]?.message?.content?.trim() || text;

    // animationHint : texte normalisé pour le mapping Lottie
    const animationHint = text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\s\-']/g, "");

    return new Response(
      JSON.stringify({ success: true, translatedText, animationHint }),
      { headers: CORS }
    );

  } catch (error: any) {
    console.error("[translate-text-to-sign]", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: CORS }
    );
  }
});
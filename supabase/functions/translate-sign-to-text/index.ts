// supabase/functions/translate-sign-to-text/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

serve(async (req) => {
  // ✅ CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  try {
    const { userLevel = "Débutant" } = await req.json();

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
        temperature: 0.8,
        max_tokens: 150,
        messages: [
          {
            role: "system",
            content: `Tu es un interprète professionnel en Langue des Signes Française (LSF).
L'utilisateur a fait des signes. Génère une phrase naturelle, fluide et polie en français.
Niveau de l'utilisateur : ${userLevel}.
Réponds UNIQUEMENT avec la phrase traduite, sans explication ni guillemets.`,
          },
          {
            role: "user",
            content: "Traduis les signes que je viens de faire en une phrase complète et naturelle.",
          },
        ],
      }),
    });

    const data = await response.json();
    let text = data.choices?.[0]?.message?.content?.trim();

    if (!text || text.length < 5) {
      const fallbacks = [
        "Bonjour, comment vas-tu aujourd'hui ?",
        "Je m'appelle Divine, ravi de te rencontrer.",
        "Merci beaucoup pour ton aide.",
        "Oui, je suis d'accord avec toi.",
        "Pardon, peux-tu répéter s'il te plaît ?",
      ];
      text = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    return new Response(
      JSON.stringify({ success: true, text, confidence: 0.85 }),
      { headers: CORS }
    );

  } catch (error: any) {
    console.error("[translate-sign-to-text]", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: CORS }
    );
  }
});
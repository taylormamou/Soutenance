import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { text, userLevel = "Intermédiaire" } = await req.json();

    if (!text?.trim()) {
      return new Response(
        JSON.stringify({ success: false, error: "Texte requis" }),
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

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: `Tu es un expert en Langue des Signes Française (LSF).
Traduis le texte fourni en une version claire, naturelle et adaptée à la LSF.
Adapte la complexité au niveau ${userLevel}.
Réponds UNIQUEMENT avec la traduction, sans explication ni commentaire.`,
          },
          {
            role: "user",
            content: text,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq API ${response.status}: ${err}`);
    }

    const data = await response.json();
    const translatedText =
      data.choices?.[0]?.message?.content?.trim() || text;

    return new Response(
      JSON.stringify({
        success: true,
        originalText: text,
        translatedText,
        animationHint: text.toLowerCase(),
      }),
      { headers: CORS }
    );
  } catch (error: any) {
    console.error("[translate-text-to-sign] Erreur :", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Erreur de traduction" }),
      { status: 500, headers: CORS }
    );
  }
});
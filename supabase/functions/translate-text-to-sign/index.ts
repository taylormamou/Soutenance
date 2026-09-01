import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: "Body JSON invalide" }),
        { status: 400, headers: CORS }
      );
    }

    const text = String(body?.text ?? "").trim();
    const userLevel = body?.userLevel ?? "Intermédiaire";

    if (!text) {
      return new Response(
        JSON.stringify({ success: false, error: "Texte requis" }),
        { status: 400, headers: CORS }
      );
    }

    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "Clé GROQ non configurée dans les secrets Supabase" }),
        { status: 500, headers: CORS }
      );
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          temperature: 0.3,
          max_tokens: 500,
          messages: [
            {
              role: "system",
              content: `Tu es expert en Langue des Signes Française (LSF).

Réponds UNIQUEMENT avec un JSON valide, sans markdown, sans texte autour :
{
  "translatedText": "phrase claire en français",
  "signs": ["mot1", "mot2", "mot3"]
}

Règles pour signs :
- chaque élément = UN signe entier (concept), en minuscules
- exemples : bonjour, merci, bien, comment, ca-va, oui, non
- NE JAMAIS découper un mot connu en lettres (interdit : b,i,e,n pour bien)
- noms propres = un seul élément
- niveau utilisateur : ${userLevel}`,
            },
            {
              role: "user",
              content: text,
            },
          ],
        }),
      }
    );

    const rawText = await response.text();
    console.log("Groq status:", response.status);
    console.log("Groq raw:", rawText.slice(0, 500));

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Groq ${response.status}: ${rawText}`,
        }),
        { status: 500, headers: CORS }
      );
    }

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: "Réponse Groq non JSON" }),
        { status: 500, headers: CORS }
      );
    }

    const content =
      data?.choices?.[0]?.message?.content?.trim() ?? "{}";

    let translatedText = text;
    let signs: string[] = [];

    try {
      const match = content.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : content);
      translatedText = String(parsed.translatedText ?? text).trim();
      if (Array.isArray(parsed.signs)) {
        signs = parsed.signs
          .map((s: unknown) => String(s).toLowerCase().trim())
          .filter(Boolean);
      }
    } catch {
      // Fallback : mots entiers, jamais lettre par lettre
      signs = text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter(Boolean);
    }

    if (!signs.length) {
      signs = text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter(Boolean);
    }

    return new Response(
      JSON.stringify({
        success: true,
        originalText: text,
        translatedText,
        signs,
      }),
      { headers: CORS }
    );
  } catch (error: any) {
    console.error("[translate-text-to-sign]", error?.message ?? error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error?.message || "Erreur de traduction",
      }),
      { status: 500, headers: CORS }
    );
  }
});
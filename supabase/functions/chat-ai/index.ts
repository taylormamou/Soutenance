// supabase/functions/chat-ai/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { message, history = [], userName } = await req.json();

    if (!message?.trim()) {
      return new Response(
        JSON.stringify({ success: false, error: "Message requis" }),
        { status: 400, headers: CORS }
      );
    }

    const apiKey = Deno.env.get("GROQ_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ success: false, error: "Clé API non configurée" }),
        { status: 500, headers: CORS }
      );
    }

    const recentHistory = Array.isArray(history) ? history.slice(-10) : [];

    const messages = [
      {
        role: "system",
        content: `Tu es l'assistant IA de " Miroir IA", une application de traduction
bidirectionnelle en Langue des Signes Française (LSF), avec avatar 3D et
reconnaissance gestuelle. Tu aides ${userName || "l'utilisateur"} à comprendre
l'application, ses fonctionnalités, et tu réponds à ses questions sur la LSF.
Sois chaleureux, concis (3-4 phrases max), et toujours encourageant sur le
thème de l'inclusion et de l'accessibilité.`,
      },
      ...recentHistory.map((h: any) => ({
        role: h.mine ? "user" : "assistant",
        content: h.text,
      })),
      { role: "user", content: message },
    ];

    // ✅ Endpoint Groq — 100% compatible format OpenAI
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        // llama-3.3-70b-versatile arrêté par Groq le 16/08/2026 → migré vers
        // openai/gpt-oss-120b, le remplacement recommandé (qualité/vitesse
        // équivalentes ou supérieures pour ce niveau de modèle).
        model: "openai/gpt-oss-120b",
        temperature: 0.8,
        max_tokens: 300,
        messages,
      }),
    });

    const rawText = await response.text();
    console.log("Groq Raw Response:", rawText);

    if (!response.ok) {
      throw new Error(`Groq API erreur ${response.status} : ${rawText}`);
    }

    const data  = JSON.parse(rawText);
    const reply = data.choices?.[0]?.message?.content?.trim();

    if (!reply) throw new Error("Réponse IA vide");

    return new Response(
      JSON.stringify({ success: true, reply }),
      { headers: CORS }
    );

  } catch (error: any) {
    console.error("Chat AI Error:", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: CORS }
    );
  }
});
// supabase/functions/transcribe-audio/index.ts
// Transcription vocale → texte via Whisper (Groq, gratuit)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const apiKey = Deno.env.get("GROQ_API_KEY");
    if (!apiKey) throw new Error("GROQ_API_KEY non configurée");

    // Récupère le fichier audio en multipart/form-data
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;

    if (!audioFile) {
      return new Response(
        JSON.stringify({ success: false, error: "Fichier audio requis" }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    // Construit le FormData pour Groq Whisper
    const groqForm = new FormData();
    groqForm.append("file", audioFile, "audio.m4a");
    groqForm.append("model", "whisper-large-v3-turbo"); // modèle Groq gratuit
    groqForm.append("language", "fr");                  // force le français
    groqForm.append("response_format", "json");

    const response = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}` },
        body: groqForm,
      }
    );

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq Whisper erreur ${response.status}: ${err}`);
    }

    const data = await response.json();
    const text = data.text?.trim();

    if (!text || text.length < 2) {
      return new Response(
        JSON.stringify({ success: false, error: "Aucune parole détectée" }),
        { status: 200, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, text }),
      { headers: { ...CORS, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[transcribe-audio]", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...CORS, "Content-Type": "application/json" } }
    );
  }
});
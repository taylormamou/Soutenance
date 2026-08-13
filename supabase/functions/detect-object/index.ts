import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

const FASTAPI_URL = Deno.env.get("FASTAPI_URL") || "http://192.168.1.45:8000/detect";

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

    // 1. Détection YOLO via FastAPI local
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

    // 2. Si des objets sont détectés, enrichir avec Groq
    let aiDescription = "";
    if (detections.length > 0) {
      const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");

      if (GROQ_API_KEY) {
        const labelList = detections
          .map((d) => `${d.label} (${Math.round(d.confidence * 100)}%)`)
          .join(", ");

        const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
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
                content:
                  "Tu es l'assistant de Mon Miroir IA, une app inclusive pour personnes sourdes et malentendantes. Décris brièvement les objets détectés en 1-2 phrases claires et utiles en français.",
              },
              {
                role: "user",
                content: `Les objets suivants ont été détectés dans l'image : ${labelList}. Décris-les de façon naturelle et utile.`,
              },
            ],
            temperature: 0.6,
            max_tokens: 150,
          }),
        });

        if (groqResponse.ok) {
          const groqData = await groqResponse.json();
          aiDescription =
            groqData.choices?.[0]?.message?.content?.trim() || "";
        }
      }
    }

    return new Response(
      JSON.stringify({
        ...yoloData,
        aiDescription: aiDescription || null,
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
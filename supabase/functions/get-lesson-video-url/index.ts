// supabase/functions/get-lesson-video-url/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface RequestBody {
  lessonId: string
}

serve(async (req) => {
  try {
    // Vérifier l'authentification
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Non autorisé' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    )

    // Récupérer l'utilisateur
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Utilisateur non trouvé' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const { lessonId } = await req.json() as RequestBody

    if (!lessonId) {
      return new Response(
        JSON.stringify({ error: 'ID de leçon manquant' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Récupérer la leçon
    const { data: lesson, error: lessonError } = await supabaseClient
      .from('lessons')
      .select('video_url, title')
      .eq('id', lessonId)
      .single()

    if (lessonError || !lesson) {
      return new Response(
        JSON.stringify({ error: 'Leçon non trouvée' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Générer une URL signée pour la vidéo
    // Supposons que la vidéo est stockée dans Supabase Storage
    const videoPath = lesson.video_url.replace('https://your-bucket.supabase.co/storage/v1/object/public/videos/', '')
    
    const { data: signedUrl, error: urlError } = await supabaseClient
      .storage
      .from('videos')
      .createSignedUrl(videoPath, 3600) // URL valable 1 heure

    if (urlError) {
      // Fallback: retourner l'URL publique si disponible
      return new Response(
        JSON.stringify({ url: lesson.video_url }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ 
        url: signedUrl.signedUrl,
        lesson: {
          id: lessonId,
          title: lesson.title
        }
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Erreur:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Erreur serveur', 
        details: error.message 
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
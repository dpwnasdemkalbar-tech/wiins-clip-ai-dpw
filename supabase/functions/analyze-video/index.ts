import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, message: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ ok: false, message: "Silakan login terlebih dahulu." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!supabaseUrl || !anonKey) return json({ ok: false, message: "Konfigurasi Supabase belum lengkap." }, 500);
  if (!geminiKey) return json({ ok: false, message: "Kunci Gemini belum dipasang pada Supabase Edge Function Secrets." }, 503);

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return json({ ok: false, message: "Sesi login tidak valid. Silakan login ulang." }, 401);

  let body: { url?: string; clipCount?: number };
  try { body = await req.json(); } catch { return json({ ok: false, message: "Format permintaan tidak valid." }, 400); }

  const videoUrl = (body.url || "").trim();
  let parsed: URL;
  try { parsed = new URL(videoUrl); } catch { return json({ ok: false, message: "URL video tidak valid." }, 400); }
  if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(parsed.hostname)) {
    return json({ ok: false, message: "Hanya URL YouTube yang didukung." }, 400);
  }
  const clipCount = Math.min(8, Math.max(1, Math.floor(Number(body.clipCount) || 8)));

  const { data: history, error: insertError } = await supabase
    .from("analysis_history")
    .insert({ user_id: user.id, video_url: videoUrl, status: "pending", result: { requestedClipCount: clipCount, selectedClipIds: [] } })
    .select("id")
    .single();
  if (insertError || !history) return json({ ok: false, message: "Tidak dapat membuat riwayat analisis. Periksa tabel analysis_history." }, 500);

  try {
    const prompt = `Analisis video YouTube ini untuk menemukan tepatnya hingga ${clipCount} momen terbaik yang berpotensi menjadi klip pendek media sosial.
Pilih momen yang punya hook kuat, emosi, informasi bernilai, humor, kejutan, atau pernyataan yang mudah dibagikan. Jangan mengarang isi video.
Buat klip yang berdiri sendiri, tidak tumpang tindih, idealnya sekitar 20 sampai 60 detik. Timestamp harus mengacu pada posisi aktual dalam video dan ditulis sebagai detik dari awal video.
Kembalikan maksimal ${clipCount} klip, urutkan dari potensi paling kuat. Jika video tidak memiliki cukup momen yang layak, kembalikan lebih sedikit. Berikan judul singkat, ringkasan, waktu mulai dan akhir dalam detik (angka), serta alasan pemilihan. Bahasa Indonesia.`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              { text: prompt },
              { fileData: { mimeType: "video/youtube", fileUri: videoUrl } },
            ],
          }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                clips: {
                  type: "ARRAY",
                  minItems: 1,
                  maxItems: clipCount,
                  items: {
                    type: "OBJECT",
                    properties: {
                      title: { type: "STRING", description: "Judul singkat klip" },
                      summary: { type: "STRING", description: "Ringkasan isi momen" },
                      start_seconds: { type: "NUMBER", description: "Waktu mulai dalam detik" },
                      end_seconds: { type: "NUMBER", description: "Waktu akhir dalam detik" },
                      reason: { type: "STRING", description: "Alasan klip menarik" },
                    },
                    required: ["title", "summary", "start_seconds", "end_seconds", "reason"],
                  },
                },
              },
              required: ["clips"],
            },
          },
        }),
      },
    );

    const geminiData = await geminiResponse.json();
    if (!geminiResponse.ok) {
      const providerMessage = geminiData?.error?.message || "Gemini gagal menganalisis video.";
      throw new Error(providerMessage);
    }

    const responseText = geminiData?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("");
    if (!responseText) throw new Error("Gemini tidak mengembalikan hasil. Pastikan video YouTube bersifat publik.");

    const parsedResult = JSON.parse(responseText);
    const clips = (Array.isArray(parsedResult.clips) ? parsedResult.clips : [])
      .slice(0, clipCount)
      .filter((clip: Record<string, unknown>) =>
        typeof clip.title === "string" &&
        typeof clip.summary === "string" &&
        Number.isFinite(Number(clip.start_seconds)) &&
        Number.isFinite(Number(clip.end_seconds)) &&
        Number(clip.end_seconds) > Number(clip.start_seconds)
      )
      .map((clip: Record<string, unknown>, index: number) => ({
        id: `clip-${index + 1}`,
        title: String(clip.title),
        summary: String(clip.summary),
        startSeconds: Math.max(0, Math.round(Number(clip.start_seconds))),
        endSeconds: Math.max(1, Math.round(Number(clip.end_seconds))),
        reason: String(clip.reason || ""),
      }));

    if (clips.length === 0) throw new Error("Tidak ditemukan rekomendasi klip yang valid dari video ini.");

    const result = { clips, requestedClipCount: clipCount, selectedClipIds: [] as string[] };
    const { error: updateError } = await supabase
      .from("analysis_history")
      .update({ status: "completed", result, updated_at: new Date().toISOString() })
      .eq("id", history.id);
    if (updateError) throw new Error("Hasil AI dibuat, tetapi gagal disimpan ke riwayat.");

    return json({ ok: true, analysisId: history.id, clips, requestedClipCount: clipCount });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analisis gagal. Silakan coba lagi.";
    await supabase.from("analysis_history")
      .update({ status: "failed", result: { error: message }, updated_at: new Date().toISOString() })
      .eq("id", history.id);
    return json({ ok: false, message }, 502);
  }
});

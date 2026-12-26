import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return Response.json({ ok: false, message: "Method not allowed" }, { status: 405, headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return Response.json({ ok: false, message: "Authentication required" }, { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return Response.json({ ok: false, message: "Invalid session" }, { status: 401, headers: corsHeaders });
  }

  let body: { url?: string };
  try { body = await req.json(); } catch {
    return Response.json({ ok: false, message: "Invalid JSON body" }, { status: 400, headers: corsHeaders });
  }

  const videoUrl = (body.url || "").trim();
  let parsed: URL;
  try { parsed = new URL(videoUrl); } catch {
    return Response.json({ ok: false, message: "URL video tidak valid" }, { status: 400, headers: corsHeaders });
  }
  if (!["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(parsed.hostname)) {
    return Response.json({ ok: false, message: "Hanya URL YouTube yang didukung" }, { status: 400, headers: corsHeaders });
  }

  // AI transcript extraction and Gemini processing will be added in the next phase.
  return Response.json({ ok: false, message: "Modul analisis AI belum diaktifkan. Integrasi transkrip dan Gemini adalah tahap berikutnya." }, { status: 501, headers: corsHeaders });
});

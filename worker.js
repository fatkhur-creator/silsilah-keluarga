export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/tree") {
      if (request.method === "GET") {
        try {
          if (!env.DB) {
            return Response.json(
              { error: "Database D1 (DB) belum terhubung di wrangler.jsonc" },
              { status: 500 }
            );
          }

          const row = await env.DB.prepare(
            "SELECT data_json, updated_at FROM keluarga_state WHERE id = 1"
          ).first();

          if (!row) {
            return Response.json({
              familyName: "Silsilah Keluarga Besar",
              members: [],
              updatedAt: null,
            });
          }

          const parsed = JSON.parse(row.data_json);
          return Response.json({
            familyName: parsed.familyName || "Silsilah Keluarga Besar",
            members: Array.isArray(parsed.members) ? parsed.members : [],
            updatedAt: row.updated_at,
          });
        } catch (err) {
          return Response.json(
            { error: "Gagal membaca database: " + err.message },
            { status: 500 }
          );
        }
      }

      if (request.method === "POST") {
        try {
          const configuredPin = String(env.EDIT_PIN || "").trim();
          if (!configuredPin) {
            return Response.json(
              { error: "EDIT_PIN belum diatur di Settings Cloudflare Worker!" },
              { status: 500 }
            );
          }

          const body = await request.json();
          const inputPin = String(body.pin || "").trim();

          if (!inputPin || inputPin !== configuredPin) {
            return Response.json(
              { error: "PIN Keluarga salah!" },
              { status: 401 }
            );
          }

          if (body.action === "verify") {
            return Response.json({ ok: true });
          }

          if (!env.DB) {
            return Response.json(
              { error: "Database D1 (DB) belum terhubung" },
              { status: 500 }
            );
          }

          const payload = JSON.stringify({
            familyName: String(body.familyName || "Silsilah Keluarga Besar").slice(0, 120),
            members: Array.isArray(body.members) ? body.members : [],
          });

          await env.DB.prepare(
            `INSERT INTO keluarga_state (id, data_json, updated_at)
             VALUES (1, ?, datetime('now'))
             ON CONFLICT(id) DO UPDATE SET
               data_json = excluded.data_json,
               updated_at = datetime('now')`
          )
            .bind(payload)
            .run();

          return Response.json({ ok: true });
        } catch (err) {
          return Response.json(
            { error: "Gagal menyimpan ke database: " + err.message },
            { status: 500 }
          );
        }
      }
    }

    return env.ASSETS.fetch(request);
  },
};

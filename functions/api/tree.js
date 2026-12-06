export async function onRequestGet(context) {
  const { env } = context;
  try {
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

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const expectedPin = String(env.EDIT_PIN || "123456");

    if (String(body.pin || "") !== expectedPin) {
      return Response.json(
        { error: "PIN Keluarga salah!" },
        { status: 401 }
      );
    }

    // Jika hanya mengecek kebenaran PIN saat membuka Mode Edit
    if (body.action === "verify") {
      return Response.json({ ok: true });
    }

    const payload = JSON.stringify({
      familyName: String(body.familyName || "Silsilah Keluarga Besar").slice(0, 100),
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

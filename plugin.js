const COPIES = {
  tt21357150: {
    ref: "tt21357150",
    id: "tt21357150",
    kind: "movie",
    title: "Avengers: Doomsday",
    url: "https://huggingface.co/datasets/JuanDEVGroup/jvc-v/resolve/main/19511313a38e22b6.bin",
    size: 4662897161,
    ivPrefix: "19511313a38e22b6",
    mime: "video/x-matroska",
    label: "JuanCryptVideo (Mejorado) | 1080p",
  },
  rickroll: {
    ref: "rickroll",
    id: "rickroll",
    kind: "movie",
    title: "Never Gonna Give You Up",
    url: "https://huggingface.co/datasets/JuanDEVGroup/jvc-v/resolve/main/0c00bbefac620ab7.bin",
    size: 21082324,
    ivPrefix: "0c00bbefac620ab7",
    mime: "video/mp4",
    label: "Rickroll JCV | 720p",
    alternatives: [{ ref: "rickroll_4k", label: "Rickroll JCV | 4K" }],
  },
  rickroll_4k: {
    ref: "rickroll_4k",
    id: "rickroll_4k",
    kind: "movie",
    title: "Never Gonna Give You Up",
    url: "https://huggingface.co/datasets/JuanDEVGroup/jvc-v/resolve/main/84ac92b20fdd77bd.bin",
    size: 243823847,
    ivPrefix: "84ac92b20fdd77bd",
    mime: "video/mp4",
    label: "Rickroll JCV | 4K",
    alternatives: [{ ref: "rickroll", label: "Rickroll JCV | 720p" }],
  },
};

export async function home() {
  return [];
}

export async function screen() {
  return {
    type: "Column",
    padding: 24,
    gap: 16,
    children: [
      { type: "Text", text: "Doomsday Player", style: "h2" },
      { type: "Text", text: "Reproducción directa cifrada (AES-256-CTR)", style: "caption", color: "muted" },
      {
        type: "Button",
        key: "play_doomsday",
        labelText: "Reproducir Doomsday",
        labelTextEn: "Play Doomsday",
        onPressed: {
          go: {
            play: {
              ref: COPIES.tt21357150.ref,
              id: COPIES.tt21357150.id,
              kind: COPIES.tt21357150.kind,
              title: COPIES.tt21357150.title,
            },
          },
        },
      },
      {
        type: "Button",
        key: "play_rickroll",
        variant: "secondary",
        labelText: "Reproducir Rickroll",
        labelTextEn: "Play Rickroll",
        onPressed: {
          go: {
            play: {
              ref: COPIES.rickroll.ref,
              id: COPIES.rickroll.id,
              kind: COPIES.rickroll.kind,
              title: COPIES.rickroll.title,
            },
          },
        },
      },
    ],
  };
}

export async function screenEvent() {
  return null;
}

export async function resolve(ref) {
  if (!kino.secret("jcvKey")) {
    throw kino.error("auth_required", "Falta el secreto sellado jcvKey.");
  }
  const key = String(ref || "").trim();
  const item = COPIES[key];
  if (!item) throw kino.error("not_found", "Título no encontrado.");
  const out = {
    source: "plugin",
    handle: key,
    size: item.size,
    mime: item.mime,
    label: item.label,
    expiresInSeconds: 86400,
  };
  if (Array.isArray(item.alternatives) && item.alternatives.length) {
    out.alternatives = item.alternatives;
  }
  return out;
}

export async function read({ handle, offset, length }) {
  const item = COPIES[String(handle || "").trim()];
  if (!item) throw kino.error("not_found", "Copia no encontrada.");
  const start = Number(offset);
  const len = Number(length);
  if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(len) || len <= 0) {
    throw kino.error("bad_request", "Rango inválido.");
  }
  const end = Math.min(item.size - 1, start + len - 1);
  if (end < start) return { bytes: "" };

  const r = await kino.fetch(item.url, {
    headers: { Range: `bytes=${start}-${end}` },
    maxBytes: end - start + 17,
    timeoutMs: 18000,
  });
  if (r.status !== 206) throw kino.error("unavailable", "El servidor no aceptó Range.");

  const block = BigInt(start) / 16n;
  const iv = item.ivPrefix + block.toString(16).padStart(16, "0");
  const bytes = kino.crypto.decrypt("aes-256-ctr", {
    key: kino.secret("jcvKey"),
    iv,
    ivEncoding: "hex",
    data: r.base64(),
    inputEncoding: "base64",
    outputEncoding: "base64",
  });
  return { bytes };
}

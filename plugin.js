const MOVIE = {
  ref: "tt21357150",
  id: "tt21357150",
  kind: "movie",
  title: "Avengers: Doomsday",
};

const JCV_COPY = {
  url: "https://huggingface.co/datasets/JuanDEVGroup/jvc-v/resolve/main/19511313a38e22b6.bin",
  size: 4662897161,
  ivPrefix: "19511313a38e22b6",
  mime: "video/x-matroska",
  label: "JuanCryptVideo (Mejorado) | 1080p",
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
      { type: "Text", text: "Avengers: Doomsday", style: "h2" },
      { type: "Text", text: "Reproducción directa cifrada (AES-256-CTR)", style: "caption", color: "muted" },
      {
        type: "Button",
        key: "play_doomsday",
        labelText: "Reproducir ahora",
        labelTextEn: "Play now",
        onPressed: { go: { play: MOVIE } },
      },
    ],
  };
}

export async function screenEvent() {
  return null;
}

export async function resolve() {
  if (!kino.secret("jcvKey")) {
    throw kino.error("auth_required", "Falta el secreto sellado jcvKey.");
  }
  return {
    source: "plugin",
    handle: "doomsday",
    size: JCV_COPY.size,
    mime: JCV_COPY.mime,
    label: JCV_COPY.label,
    expiresInSeconds: 86400,
  };
}

export async function read({ handle, offset, length }) {
  if (handle !== "doomsday") throw kino.error("not_found", "Copia no encontrada.");
  const start = Number(offset);
  const len = Number(length);
  if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(len) || len <= 0) {
    throw kino.error("bad_request", "Rango inválido.");
  }
  const end = Math.min(JCV_COPY.size - 1, start + len - 1);
  if (end < start) return { bytes: "" };

  const r = await kino.fetch(JCV_COPY.url, {
    headers: { Range: `bytes=${start}-${end}` },
    maxBytes: end - start + 17,
    timeoutMs: 18000,
  });
  if (r.status !== 206) throw kino.error("unavailable", "El servidor no aceptó Range.");

  const block = BigInt(start) / 16n;
  const iv = JCV_COPY.ivPrefix + block.toString(16).padStart(16, "0");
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

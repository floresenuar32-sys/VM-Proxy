import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

import { createBareServer } from "@nebula-services/bare-server-node";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));
const server = http.createServer();
const bareServer = createBareServer("/fq/");

const PORT = process.env.PORT || 3000;


app.post("/api/chat", async (req, res) => {
  try {
    const key = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || process.env.AI_API_KEY;
    if (!key) {
      return res.status(503).json({
        error: "AI not configured. Set OPENROUTER_API_KEY in Render Environment."
      });
    }

    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const clean = messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant" || m.role === "system"))
      .slice(-20)
      .map((m) => ({ role: m.role, content: String(m.content || "").slice(0, 4000) }));

    if (!clean.length) {
      return res.status(400).json({ error: "No messages" });
    }

    // OpenRouter by default (OpenAI-compatible). Override with env if needed.
    const base = process.env.AI_BASE_URL || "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";
    const model = process.env.AI_MODEL || "openai/gpt-4o-mini";
    const keyHeader = key;

    const r = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.AI_SITE_URL || "https://vm-desktop.local",
        "X-Title": process.env.AI_SITE_NAME || "VM Desktop"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant inside a desktop called VM. Be concise."
          },
          ...clean
        ],
        temperature: 0.7,
        max_tokens: 800
      })
    });

    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = data?.error?.message || data?.error || r.statusText || "AI request failed";
      return res.status(r.status).json({ error: String(msg) });
    }

    const text = data?.choices?.[0]?.message?.content || "";
    return res.json({ text });
  } catch (err) {
    console.error("AI error:", err);
    return res.status(500).json({ error: "Server AI error" });
  }
});


app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    service: "Duckplay",
    proxy: "Ultraviolet + BareMux + EpoxyTransport",
    bare: "/fq/",
    ultraviolet: "/a/",
    baremux: "/baremux/",
    epoxy: "/epoxy/"
  });
});

// Página principal
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// IMPORTANTE: publicar el Service Worker de la raíz
app.get("/sw.js", (req, res) => {
  res.sendFile(path.join(__dirname, "sw.js"));
});

// Archivos de Ultraviolet
app.use(
  "/assets",
  express.static(path.join(__dirname, "assets"), {
    fallthrough: false,
    dotfiles: "deny"
  })
);

// Archivos de BareMux
app.use(
  "/baremux",
  express.static(baremuxPath, {
    fallthrough: false
  })
);

// Archivos de EpoxyTransport
app.use(
  "/epoxy",
  express.static(epoxyPath, {
    fallthrough: false
  })
);

// Rutas inexistentes
app.use((req, res) => {
  res.status(404).send("Página no encontrada");
});

// Manejo de errores
app.use((err, req, res, next) => {
  console.error("Error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).send("Error interno del servidor");
});

// Bare Server: solicitudes HTTP
server.on("request", (req, res) => {
  if (bareServer.shouldRoute(req)) {
    bareServer.routeRequest(req, res);
  } else {
    app(req, res);
  }
});

// Bare Server: WebSocket
server.on("upgrade", (req, socket, head) => {
  if (bareServer.shouldRoute(req)) {
    bareServer.routeUpgrade(req, socket, head);
  } else {
    socket.end();
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Duckplay activo en el puerto ${PORT}`);
});

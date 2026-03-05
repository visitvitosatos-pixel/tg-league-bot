const { Telegraf, Markup } = require("telegraf");

function safeEnv(name) {
  const v = process.env[name];
  return typeof v === "string" && v.trim().length ? v.trim() : "";
}

const BOT_TOKEN = safeEnv("BOT_TOKEN");
const bot = BOT_TOKEN
  ? new Telegraf(BOT_TOKEN, { telegram: { webhookReply: false } })
  : null;

if (bot) {
  bot.start((ctx) => {
    return ctx.reply(
      "Бот онлайн ✅\n\nКоманды:\n/ping — проверка\n",
      Markup.inlineKeyboard([[Markup.button.callback("🏓 Ping", "ping")]])
    );
  });

  bot.command("ping", (ctx) => ctx.reply("pong"));

  bot.action("ping", async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply("pong");
  });

  bot.catch((err) => console.error("telegraf error:", err));
}

async function readRawBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.length) {
    try { return JSON.parse(req.body); } catch { /* ignore */ }
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  if (!body) return {};
  return JSON.parse(body);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(200).send("OK");

  console.log("Webhook hit. Has bot:", !!bot);

  if (!bot) {
    console.error("BOT_TOKEN missing on runtime. Set it in Vercel env (Production).");
    return res.status(200).send("OK");
  }

  try {
    const update = await readRawBody(req);
    await bot.handleUpdate(update);
  } catch (err) {
    console.error("Webhook handler error:", err?.message || err);
  }

  return res.status(200).send("OK");
};

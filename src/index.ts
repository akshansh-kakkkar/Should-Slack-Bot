
interface Env {
  SLACK_BOT_TOKEN: string;
  SLACK_SIGNING_SECRET: string;
  TARGET_CHANNEL_ID: string;
}

const KEYWORDS = ["south korea"];

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {

    if (request.method !== "POST") {
      return new Response("Bot is running!");
    }

    const body = await request.text();
    const timestamp = request.headers.get(
      "x-slack-request-timestamp"
    );
    const signature = request.headers.get(
      "x-slack-signature"
    );

    if (
      !timestamp ||
      !signature ||
      !/^\d+$/.test(timestamp) ||
      Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
      !/^v0=[a-f0-9]{64}$/.test(signature)
    ) {
      return new Response("Unauthorized", { status: 401 });
    }

    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(env.SLACK_SIGNING_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const bytes = Uint8Array.from(
      signature.slice(3).match(/.{2}/g)!,
      hex => parseInt(hex, 16)
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      bytes,
      encoder.encode(`v0:${timestamp}:${body}`)
    );

    if (!valid) {
      return new Response("Unauthorized", { status: 401 });
    }

    const data = JSON.parse(body);

    if (data.type === "url_verification") {
      return Response.json({
        challenge: data.challenge
      });
    }

    const event = data.event;

    if (
      data.type !== "event_callback" ||
      !event ||
      event.type !== "message" ||
      event.channel !== env.TARGET_CHANNEL_ID ||
      event.bot_id ||
      event.subtype
    ) {
      return new Response("OK");
    }

    const message = (event.text || "").toLowerCase();

    if (!KEYWORDS.some(word => message.includes(word))) {
      return new Response("OK");
    }

    ctx.waitUntil(
      fetch("https://slack.com/api/chat.postMessage", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.SLACK_BOT_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          channel: env.TARGET_CHANNEL_ID,
          thread_ts: event.thread_ts || event.ts,
          text: "gng see you in seoul :southkoreaparrot:"
        })
      }).then(async response => {
        console.log(await response.json());
      })
    );

    return new Response("OK");
  }
};

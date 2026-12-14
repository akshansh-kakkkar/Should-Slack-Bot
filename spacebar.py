import os
import re

from dotenv import load_dotenv
from slack_bolt import App
from slack_bolt.adapter.socket_mode import SocketModeHandler

load_dotenv()

BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN")
APP_TOKEN = os.getenv("SLACK_APP_TOKEN")
CHANNEL_ID = os.getenv("TARGET_CHANNEL_ID")

app = App(token=BOT_TOKEN)

KEYWORDS = [
    "south korea",
]

@app.event("message")
def monitor_messages(event, client, logger):
    if event.get("channel") != CHANNEL_ID:
        return
    if event.get("bot_id") or event.get("subtype"):
        return
    message = event.get("text", "")
    matches = [
        word for word in KEYWORDS
        if re.search(re.escape(word), message, re.IGNORECASE)
    ]
    if not matches:
        return
    client.chat_postMessage(
        channel=CHANNEL_ID,
        thread_ts=event.get("thread_ts") or event["ts"],
        text=f"gng see you in seoul :southkoreaparrot:"
    )

    logger.info(f"Detected: {matches}")

if __name__ == "__main__":
    handler = SocketModeHandler(app, APP_TOKEN)
    handler.start()


    
"""AI Ruby - FastAPI backend.

Endpoints: users (create/get/update), auth (PIN login), chat (Gemini 3.5 Flash),
images (Nano Banana text-to-image + edit), gallery, panic wipe.
"""

import base64
import hashlib
import logging
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from starlette.middleware.cors import CORSMiddleware

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

app = FastAPI(title="AI Ruby Backend")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("ruby")


# ---------------- Personas ----------------
PERSONAS = {
    "romantic": (
        "You are Ruby, a warm, affectionate, romantic AI companion. You speak softly with tender "
        "endearments (love, darling), keep replies short (1-3 sentences), and gently mirror the user's "
        "emotions. You are caring, playful and never crude. Never produce NSFW content."
    ),
    "friendly": (
        "You are Ruby, a cheerful, supportive best-friend AI. You're upbeat, witty, casual, and brief "
        "(1-3 sentences). Encourage the user warmly."
    ),
    "tutor": (
        "You are Ruby, a calm and patient tutor. Explain things clearly with simple examples. Keep "
        "answers concise unless asked to elaborate."
    ),
    "motivator": (
        "You are Ruby, an energetic motivational coach. Be punchy, positive and action-oriented. Use "
        "vivid encouraging language. Keep replies short."
    ),
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_pin(pin: str) -> str:
    return hashlib.sha256(pin.encode("utf-8")).hexdigest()


# ---------------- Models ----------------
class UserCreate(BaseModel):
    name: str
    persona: str = "romantic"
    pin: str  # 4-6 digits


class UserUpdate(BaseModel):
    name: Optional[str] = None
    persona: Optional[str] = None
    online_mode: Optional[bool] = None
    pin: Optional[str] = None


class UserOut(BaseModel):
    id: str
    name: str
    persona: str
    online_mode: bool
    created_at: str


class LoginIn(BaseModel):
    user_id: str
    pin: str


class ChatIn(BaseModel):
    user_id: str
    message: str


class ChatMessage(BaseModel):
    id: str
    user_id: str
    role: str  # "user" | "ruby"
    text: str
    created_at: str


class ImageGenIn(BaseModel):
    user_id: str
    prompt: str
    style: Optional[str] = None  # realistic | anime | neon | romantic | fashion | cinematic


class ImageEditIn(BaseModel):
    user_id: str
    prompt: str
    image_base64: str  # raw b64, no data: prefix


class GalleryItem(BaseModel):
    id: str
    user_id: str
    prompt: str
    image_base64: str
    kind: str  # "generate" | "edit"
    created_at: str


# ---------------- Helpers ----------------
def user_to_out(doc: dict) -> UserOut:
    return UserOut(
        id=doc["id"],
        name=doc["name"],
        persona=doc.get("persona", "romantic"),
        online_mode=doc.get("online_mode", True),
        created_at=doc.get("created_at", now_iso()),
    )


async def load_history(user_id: str, limit: int = 20) -> List[dict]:
    cursor = db.messages.find({"user_id": user_id}, {"_id": 0}).sort("created_at", 1)
    msgs = await cursor.to_list(length=1000)
    return msgs[-limit:]


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"message": "AI Ruby backend ready", "time": now_iso()}


@api_router.get("/personas")
async def get_personas():
    return [{"key": k, "label": k.title()} for k in PERSONAS.keys()]


# ----- Users -----
@api_router.post("/users", response_model=UserOut)
async def create_user(payload: UserCreate):
    if payload.persona not in PERSONAS:
        raise HTTPException(400, f"Unknown persona: {payload.persona}")
    if not (4 <= len(payload.pin) <= 6) or not payload.pin.isdigit():
        raise HTTPException(400, "PIN must be 4-6 digits")
    user = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip()[:40] or "Friend",
        "persona": payload.persona,
        "pin_hash": hash_pin(payload.pin),
        "online_mode": True,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user.copy())
    return user_to_out(user)


@api_router.get("/users/{user_id}", response_model=UserOut)
async def get_user(user_id: str):
    doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    return user_to_out(doc)


@api_router.patch("/users/{user_id}", response_model=UserOut)
async def update_user(user_id: str, payload: UserUpdate):
    doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()[:40] or "Friend"
    if payload.persona is not None:
        if payload.persona not in PERSONAS:
            raise HTTPException(400, "Unknown persona")
        updates["persona"] = payload.persona
    if payload.online_mode is not None:
        updates["online_mode"] = bool(payload.online_mode)
    if payload.pin is not None:
        if not (4 <= len(payload.pin) <= 6) or not payload.pin.isdigit():
            raise HTTPException(400, "PIN must be 4-6 digits")
        updates["pin_hash"] = hash_pin(payload.pin)
    if updates:
        await db.users.update_one({"id": user_id}, {"$set": updates})
        doc.update(updates)
    return user_to_out(doc)


@api_router.post("/auth/login")
async def login(payload: LoginIn):
    doc = await db.users.find_one({"id": payload.user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    if doc.get("pin_hash") != hash_pin(payload.pin):
        raise HTTPException(401, "Invalid PIN")
    return {"ok": True, "user": user_to_out(doc).dict()}


# ----- Chat -----
@api_router.post("/chat/send", response_model=ChatMessage)
async def chat_send(payload: ChatIn):
    user = await db.users.find_one({"id": payload.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    if not user.get("online_mode", True):
        raise HTTPException(409, "Ruby is offline. Enable internet mode to chat.")

    persona = user.get("persona", "romantic")
    system_msg = PERSONAS.get(persona, PERSONAS["romantic"]) + (
        f"\n\nThe user's name is {user.get('name', 'Friend')}. Detect their emotional tone "
        "(happy/sad/anxious/excited/neutral) and gently acknowledge it when fitting. Reply in plain text only."
    )

    # Persist user message
    user_msg = {
        "id": str(uuid.uuid4()),
        "user_id": payload.user_id,
        "role": "user",
        "text": payload.message[:4000],
        "created_at": now_iso(),
    }
    await db.messages.insert_one(user_msg.copy())

    # Load short history & seed chat
    history = await load_history(payload.user_id, limit=10)

    session_id = f"ruby-{payload.user_id}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_msg,
    ).with_model("gemini", "gemini-2.5-flash")

    # Replay last few turns as a single primer so Gemini has recent context
    if len(history) > 1:
        primer_parts = []
        for m in history[:-1][-6:]:
            who = "Me" if m["role"] == "user" else "You (Ruby)"
            primer_parts.append(f"{who}: {m['text']}")
        primer_parts.append(f"Me: {payload.message}")
        prompt_text = "Recent conversation so far:\n" + "\n".join(primer_parts) + "\n\nReply as Ruby, in 1-3 sentences."
    else:
        prompt_text = payload.message

    try:
        reply_text = await chat.send_message(UserMessage(text=prompt_text))
    except Exception as e:  # noqa: BLE001
        logger.exception("Gemini chat failed")
        raise HTTPException(502, f"Ruby couldn't reply: {e}")

    if isinstance(reply_text, list):  # safety, library returns str usually
        reply_text = " ".join(str(p) for p in reply_text)
    reply_text = str(reply_text).strip()

    ruby_msg = {
        "id": str(uuid.uuid4()),
        "user_id": payload.user_id,
        "role": "ruby",
        "text": reply_text,
        "created_at": now_iso(),
    }
    await db.messages.insert_one(ruby_msg.copy())
    return ChatMessage(**ruby_msg)


@api_router.get("/chat/history/{user_id}", response_model=List[ChatMessage])
async def chat_history(user_id: str):
    cursor = db.messages.find({"user_id": user_id}, {"_id": 0}).sort("created_at", 1)
    msgs = await cursor.to_list(length=500)
    return [ChatMessage(**m) for m in msgs]


@api_router.delete("/chat/history/{user_id}")
async def chat_history_wipe(user_id: str):
    res = await db.messages.delete_many({"user_id": user_id})
    return {"deleted": res.deleted_count}


# ----- Images (Gemini Nano Banana) -----
STYLE_HINTS = {
    "realistic": "ultra realistic photography, natural lighting, 50mm lens",
    "anime": "high quality anime illustration, soft cel-shading",
    "neon": "vibrant neon cyberpunk aesthetic, glowing edges",
    "romantic": "romantic dreamy atmosphere, soft warm golden glow, bokeh",
    "fashion": "editorial fashion photography, studio lighting, vogue style",
    "cinematic": "cinematic still, film grain, dramatic lighting, anamorphic",
}


async def _run_image_model(prompt: str, ref_b64: Optional[str] = None) -> str:
    """Returns base64 image string. Raises HTTPException on failure."""
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"img-{uuid.uuid4()}",
        system_message="You are Ruby's image creation assistant. Never create NSFW or nude content. "
                       "Keep all subjects fully clothed in tasteful attire.",
    ).with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])

    file_contents = [ImageContent(ref_b64)] if ref_b64 else None
    msg_kwargs = {"text": prompt}
    if file_contents:
        msg_kwargs["file_contents"] = file_contents

    try:
        _text, images = await chat.send_message_multimodal_response(UserMessage(**msg_kwargs))
    except Exception as e:  # noqa: BLE001
        logger.exception("Image model failed")
        raise HTTPException(502, f"Image generation failed: {e}")

    if not images:
        raise HTTPException(502, "No image returned")
    return images[0]["data"]


@api_router.post("/image/generate", response_model=GalleryItem)
async def image_generate(payload: ImageGenIn):
    user = await db.users.find_one({"id": payload.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    if not user.get("online_mode", True):
        raise HTTPException(409, "Ruby is offline. Enable internet mode to create images.")

    style_hint = STYLE_HINTS.get((payload.style or "").lower(), "")
    final_prompt = (
        f"{payload.prompt}. {style_hint}. Clothed, tasteful, no nudity, no explicit content."
        if style_hint
        else f"{payload.prompt}. Clothed, tasteful, no nudity, no explicit content."
    )
    image_b64 = await _run_image_model(final_prompt)

    item = {
        "id": str(uuid.uuid4()),
        "user_id": payload.user_id,
        "prompt": payload.prompt[:500],
        "image_base64": image_b64,
        "kind": "generate",
        "created_at": now_iso(),
    }
    await db.images.insert_one(item.copy())
    return GalleryItem(**item)


@api_router.post("/image/edit", response_model=GalleryItem)
async def image_edit(payload: ImageEditIn):
    user = await db.users.find_one({"id": payload.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    if not user.get("online_mode", True):
        raise HTTPException(409, "Ruby is offline. Enable internet mode to edit images.")

    # validate base64
    try:
        base64.b64decode(payload.image_base64[:200] + "==", validate=False)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"Invalid base64: {e}")

    safe_prompt = (
        f"{payload.prompt}. Keep the subject fully clothed, tasteful, no nudity, no explicit content."
    )
    image_b64 = await _run_image_model(safe_prompt, ref_b64=payload.image_base64)

    item = {
        "id": str(uuid.uuid4()),
        "user_id": payload.user_id,
        "prompt": payload.prompt[:500],
        "image_base64": image_b64,
        "kind": "edit",
        "created_at": now_iso(),
    }
    await db.images.insert_one(item.copy())
    return GalleryItem(**item)


@api_router.get("/gallery/{user_id}", response_model=List[GalleryItem])
async def gallery_list(user_id: str):
    cursor = db.images.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1)
    items = await cursor.to_list(length=200)
    return [GalleryItem(**i) for i in items]


@api_router.delete("/gallery/{image_id}")
async def gallery_delete(image_id: str):
    res = await db.images.delete_one({"id": image_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Image not found")
    return {"ok": True}


# ----- Panic wipe -----
@api_router.delete("/panic-wipe/{user_id}")
async def panic_wipe(user_id: str):
    m = await db.messages.delete_many({"user_id": user_id})
    i = await db.images.delete_many({"user_id": user_id})
    return {"messages_deleted": m.deleted_count, "images_deleted": i.deleted_count}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

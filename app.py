import os
import time
import secrets
from datetime import datetime, timedelta, timezone

import psycopg2
import psycopg2.extras
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", secrets.token_hex(32))
app.permanent_session_lifetime = timedelta(days=30)

DATABASE_URL = os.environ.get("DATABASE_URL", "")
# Một số nhà cung cấp (Neon, Render, Railway...) đưa ra chuỗi bắt đầu bằng
# "postgres://" — psycopg2 cần "postgresql://", nên tự đổi lại cho chắc.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

if not DATABASE_URL:
    raise RuntimeError(
        "Chưa có DATABASE_URL. Hãy tạo 1 PostgreSQL database (Neon) và set biến môi trường DATABASE_URL."
    )

# Owner PIN: set qua biến môi trường OWNER_PIN trên nền tảng deploy.
OWNER_PIN_HASH = generate_password_hash(os.environ.get("OWNER_PIN", "1234"))

# Trên Vercel, mỗi request có thể chạy trên 1 instance riêng (serverless),
# nên ta mở/đóng kết nối theo từng request thay vì giữ 1 pool cố định.
# Neon đã tự có pooler (pgbouncer) phía sau DATABASE_URL nên vẫn nhanh.

STAGE_NAMES = ["Trứng bí ẩn", "Mèo con", "Mèo nhí nhảnh", "Mèo hạnh phúc", "Hoàng Hậu Yêu Thương"]
STAGE_SUB = [
    "Ấp ủ bằng yêu thương để mèo nở ra nhé",
    "Mới chào đời, còn bé xíu",
    "Đang lớn lên mỗi ngày nhờ được yêu",
    "Tràn đầy hạnh phúc và năng lượng",
    "Yêu thương đã đủ đầy, mèo toả sáng rực rỡ",
]
THRESHOLDS = [3, 8, 16, 31, float("inf")]
LEVELS = {
    "co": "Có, em nhớ anh",
    "nho_nhieu": "Em nhớ anh nhiều",
    "cuc_ky": "Em cực kỳ nhớ anh 🥹",
}


def get_conn():
    return psycopg2.connect(DATABASE_URL)


def put_conn(conn):
    conn.close()


def init_db():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS feeds (
                    id SERIAL PRIMARY KEY,
                    ts BIGINT NOT NULL,
                    type TEXT NOT NULL,
                    level TEXT,
                    level_label TEXT,
                    message TEXT
                );
                """
            )
        conn.commit()
    finally:
        put_conn(conn)


def get_stage(total):
    for i, t in enumerate(THRESHOLDS):
        if total < t:
            return i
    return len(THRESHOLDS) - 1


def fetch_summary():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*), MAX(ts) FROM feeds;")
            total, last_ts = cur.fetchone()
            total = total or 0
        return {"totalFeeds": total, "lastFedAt": last_ts}
    finally:
        put_conn(conn)


def fetch_all_feeds(limit=500):
    conn = get_conn()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                "SELECT id, ts, type, level, level_label, message FROM feeds ORDER BY ts DESC LIMIT %s;",
                (limit,),
            )
            return cur.fetchall()
    finally:
        put_conn(conn)


def insert_feed(entry_type, level, level_label, message):
    ts = int(time.time() * 1000)
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO feeds (ts, type, level, level_label, message) VALUES (%s,%s,%s,%s,%s);",
                (ts, entry_type, level, level_label, message),
            )
        conn.commit()
        return ts
    finally:
        put_conn(conn)


def compute_streak(feeds):
    days = set()
    for f in feeds:
        d = datetime.fromtimestamp(f["ts"] / 1000, tz=timezone.utc).date()
        days.add(d)
    streak = 0
    cursor = datetime.now(tz=timezone.utc).date()
    while cursor in days:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return streak


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/state")
def api_state():
    summary = fetch_summary()
    stage = get_stage(summary["totalFeeds"])
    sleepy = False
    if summary["lastFedAt"]:
        hours = (int(time.time() * 1000) - summary["lastFedAt"]) / 3_600_000
        sleepy = hours >= 24
    return jsonify(
        {
            "totalFeeds": summary["totalFeeds"],
            "lastFedAt": summary["lastFedAt"],
            "stage": stage,
            "stageName": STAGE_NAMES[stage],
            "stageSub": STAGE_SUB[stage],
            "sleepy": sleepy,
            "nextThreshold": None if THRESHOLDS[stage] == float("inf") else THRESHOLDS[stage],
        }
    )


@app.route("/api/feed", methods=["POST"])
def api_feed():
    data = request.get_json(silent=True) or {}
    entry_type = data.get("type")

    if entry_type == "love":
        level = data.get("level")
        if level not in LEVELS:
            return jsonify({"error": "invalid level"}), 400
        insert_feed("love", level, LEVELS[level], None)
    elif entry_type == "message":
        text = (data.get("text") or "").strip()
        if not text:
            return jsonify({"error": "empty message"}), 400
        if len(text) > 2000:
            text = text[:2000]
        insert_feed("message", None, None, text)
    else:
        return jsonify({"error": "invalid type"}), 400

    return jsonify({"ok": True})


@app.route("/owner", methods=["GET"])
def owner_page():
    if not session.get("owner_authed"):
        return render_template("owner_login.html", error=None)

    feeds = fetch_all_feeds()
    summary = fetch_summary()
    streak = compute_streak(feeds)

    items = []
    for f in feeds:
        dt = datetime.fromtimestamp(f["ts"] / 1000).strftime("%d/%m/%Y %H:%M")
        if f["type"] == "love":
            items.append({"icon": "💗", "main": f["level_label"], "time": dt})
        else:
            items.append({"icon": "💌", "main": f["message"], "time": dt})

    return render_template(
        "owner_dashboard.html",
        total=summary["totalFeeds"],
        streak=streak,
        items=items,
    )


@app.route("/owner/login", methods=["POST"])
def owner_login():
    pin = request.form.get("pin", "")
    if check_password_hash(OWNER_PIN_HASH, pin):
        session.permanent = True
        session["owner_authed"] = True
        return redirect(url_for("owner_page"))
    return render_template("owner_login.html", error="Sai mật khẩu rồi")


@app.route("/owner/logout", methods=["POST"])
def owner_logout():
    session.pop("owner_authed", None)
    return redirect(url_for("index"))


init_db()

if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", 5000)))

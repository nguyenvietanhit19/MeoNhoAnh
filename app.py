import os
import time
import secrets
from datetime import datetime, timedelta, timezone

import psycopg2
import psycopg2.extras
from flask import Flask, render_template, request, jsonify, session, redirect, url_for, send_from_directory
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

VN_TZ = timezone(timedelta(hours=7))
DAILY_LIMIT = 3
PROPOSAL_THRESHOLD = 31  # đạt mốc này (giai đoạn cuối) sẽ hiện lời tỏ tình

STAGE_NAMES = ["Trứng bí ẩn", "Mèo con", "Mèo nhí nhảnh", "Mèo hạnh phúc", "Hoàng Hậu Yêu Thương"]
STAGE_SUB = [
    "Ấp ủ bằng yêu thương để mèo nở ra nhé",
    "Mới chào đời, còn bé xíu",
    "Đang lớn lên mỗi ngày nhờ được yêu",
    "Tràn đầy hạnh phúc và năng lượng",
    "Yêu thương đã đủ đầy, mèo toả sáng rực rỡ",
]
THRESHOLDS = [3, 8, 16, PROPOSAL_THRESHOLD, float("inf")]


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
                    message TEXT,
                    question TEXT
                );
                """
            )
            # Đảm bảo cột 'question' tồn tại kể cả với database tạo từ bản cũ.
            cur.execute("ALTER TABLE feeds ADD COLUMN IF NOT EXISTS question TEXT;")
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT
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


def get_setting(key):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT value FROM settings WHERE key = %s;", (key,))
            row = cur.fetchone()
            return row[0] if row else None
    finally:
        put_conn(conn)


def set_setting(key, value):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO settings (key, value) VALUES (%s, %s)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
                """,
                (key, value),
            )
        conn.commit()
    finally:
        put_conn(conn)


def set_setting_if_absent(key, value):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO settings (key, value) VALUES (%s, %s) ON CONFLICT (key) DO NOTHING;",
                (key, value),
            )
        conn.commit()
        with conn.cursor() as cur:
            cur.execute("SELECT value FROM settings WHERE key = %s;", (key,))
            return cur.fetchone()[0]
    finally:
        put_conn(conn)


def start_of_today_ms():
    now_vn = datetime.now(tz=VN_TZ)
    start_vn = now_vn.replace(hour=0, minute=0, second=0, microsecond=0)
    return int(start_vn.astimezone(timezone.utc).timestamp() * 1000)


def fetch_summary():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*), MAX(ts) FROM feeds;")
            total, last_ts = cur.fetchone()
            total = total or 0
            cur.execute("SELECT COUNT(*) FROM feeds WHERE ts >= %s;", (start_of_today_ms(),))
            today_count = cur.fetchone()[0] or 0
        return {"totalFeeds": total, "lastFedAt": last_ts, "todayCount": today_count}
    finally:
        put_conn(conn)


def fetch_all_feeds(limit=500):
    conn = get_conn()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                "SELECT id, ts, type, level, level_label, message, question FROM feeds ORDER BY ts DESC LIMIT %s;",
                (limit,),
            )
            return cur.fetchall()
    finally:
        put_conn(conn)


def insert_feed(entry_type, level, level_label, message, question):
    ts = int(time.time() * 1000)
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO feeds (ts, type, level, level_label, message, question) VALUES (%s,%s,%s,%s,%s,%s);",
                (ts, entry_type, level, level_label, message, question),
            )
        conn.commit()
        return ts
    finally:
        put_conn(conn)


def compute_streak(feeds):
    days = set()
    for f in feeds:
        d = datetime.fromtimestamp(f["ts"] / 1000, tz=VN_TZ).date()
        days.add(d)
    streak = 0
    cursor = datetime.now(tz=VN_TZ).date()
    while cursor in days:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return streak


@app.route("/")
def index():
    return render_template("index.html")


PUBLIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")


@app.route("/<path:filename>")
def public_files(filename):
    # Trên Vercel, thư mục public/** được CDN phục vụ trực tiếp, route này
    # thường không bị gọi tới. Route này chủ yếu để chạy được ở local
    # (python app.py), vì Flask dev server không tự biết thư mục public/.
    return send_from_directory(PUBLIC_DIR, filename)


@app.route("/api/state")
def api_state():
    summary = fetch_summary()
    stage = get_stage(summary["totalFeeds"])
    sleepy = False
    if summary["lastFedAt"]:
        hours = (int(time.time() * 1000) - summary["lastFedAt"]) / 3_600_000
        sleepy = hours >= 24

    relationship_name = get_setting("relationship_name")
    proposal_answer = get_setting("proposal_answer")
    show_proposal = summary["totalFeeds"] >= PROPOSAL_THRESHOLD and proposal_answer != "yes"

    remaining = max(0, DAILY_LIMIT - summary["todayCount"])

    return jsonify(
        {
            "totalFeeds": summary["totalFeeds"],
            "lastFedAt": summary["lastFedAt"],
            "stage": stage,
            "stageName": STAGE_NAMES[stage],
            "stageSub": STAGE_SUB[stage],
            "sleepy": sleepy,
            "nextThreshold": None if THRESHOLDS[stage] == float("inf") else THRESHOLDS[stage],
            "relationshipName": relationship_name,
            "dailyLimit": DAILY_LIMIT,
            "remainingToday": remaining,
            "showProposal": show_proposal,
            "proposalAnswer": proposal_answer,
        }
    )


@app.route("/api/relationship-name", methods=["POST"])
def api_relationship_name():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "empty name"}), 400
    if len(name) > 60:
        name = name[:60]
    saved = set_setting_if_absent("relationship_name", name)
    return jsonify({"ok": True, "relationshipName": saved})


@app.route("/api/feed", methods=["POST"])
def api_feed():
    summary = fetch_summary()
    if summary["todayCount"] >= DAILY_LIMIT:
        return jsonify({"error": "limit_reached", "message": "Hôm nay hết lượt cho ăn rồi, mai quay lại nhé 💛"}), 429

    data = request.get_json(silent=True) or {}
    entry_type = data.get("type")

    if entry_type == "love":
        question = (data.get("question") or "").strip()
        level_label = (data.get("levelLabel") or "").strip()
        level = (data.get("level") or "")[:40]
        if not question or not level_label:
            return jsonify({"error": "invalid love payload"}), 400
        insert_feed("love", level, level_label[:200], None, question[:200])
    elif entry_type == "message":
        text = (data.get("text") or "").strip()
        if not text:
            return jsonify({"error": "empty message"}), 400
        if len(text) > 2000:
            text = text[:2000]
        insert_feed("message", None, None, text, None)
    else:
        return jsonify({"error": "invalid type"}), 400

    new_summary = fetch_summary()
    return jsonify({"ok": True, "remainingToday": max(0, DAILY_LIMIT - new_summary["todayCount"])})


@app.route("/api/proposal", methods=["POST"])
def api_proposal():
    data = request.get_json(silent=True) or {}
    answer = data.get("answer")
    if answer != "yes":
        return jsonify({"error": "invalid answer"}), 400
    set_setting("proposal_answer", "yes")
    set_setting("proposal_answered_at", str(int(time.time() * 1000)))
    return jsonify({"ok": True})


@app.route("/owner", methods=["GET"])
def owner_page():
    if not session.get("owner_authed"):
        return render_template("owner_login.html", error=None)

    feeds = fetch_all_feeds()
    summary = fetch_summary()
    streak = compute_streak(feeds)
    relationship_name = get_setting("relationship_name")
    proposal_answer = get_setting("proposal_answer")

    items = []
    for f in feeds:
        dt = datetime.fromtimestamp(f["ts"] / 1000, tz=VN_TZ).strftime("%d/%m/%Y %H:%M")
        if f["type"] == "love":
            main = f"{f['question']} → {f['level_label']}" if f["question"] else f["level_label"]
            items.append({"icon": "💗", "main": main, "time": dt})
        else:
            items.append({"icon": "💌", "main": f["message"], "time": dt})

    return render_template(
        "owner_dashboard.html",
        total=summary["totalFeeds"],
        streak=streak,
        items=items,
        relationship_name=relationship_name,
        proposal_answer=proposal_answer,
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
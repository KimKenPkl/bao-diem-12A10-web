#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sinh PHIEU DIEM RIENG cho tung phu huynh - moi em mot link, chi xem duoc diem cua con minh.

Cach lam:
  1. Doc data.js (da co du Lan 1..N + Giau ki 1)
  2. Moi hoc sinh -> 1 token ngau nhien 20 ky tu (luu o tokens-private.json, KHONG push)
  3. Payload cua em do duoc MA HOA AES-256-GCM, khoa = PBKDF2(token) -> p/data/<token>.json
  4. Anh the copy sang p/img/<token>.jpg (ten file khong lo SBD)
  5. Sinh phu-huynh-links.html (chi de o may thay, KHONG push)

Chay:  python build_parent.py
       python build_parent.py --rebuild     (cap nhat du lieu, giu nguyen token cu)
"""
import argparse
import base64
import glob
import json
import os
import re
import hashlib
import secrets
import shutil
import sys
import unicodedata

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITER = 200_000
ALPHA = "abcdefghjkmnpqrstuvwxyz23456789"   # bo 0 o 1 l i de khong doc nham
TOKLEN = 20

SITE = "https://kimkenpkl.github.io/bao-diem-12A10-web/"


def repo_dir():
    hits = glob.glob(r"D:\01*\N*m h*c 2026-2027\bao-diem-12A10-web")
    if not hits:
        sys.exit("Khong tim thay thu muc repo bao-diem-12A10-web")
    return hits[0]


def b64(b):
    return base64.b64encode(b).decode("ascii")


def derive_key(tok, salt):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER)
    return kdf.derive(tok.encode("utf-8"))


def encrypt(tok, payload):
    salt = secrets.token_bytes(16)
    nonce = secrets.token_bytes(12)
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ct = AESGCM(derive_key(tok, salt)).encrypt(nonce, raw, None)
    return {"v": 1, "it": ITER, "s": b64(salt), "n": b64(nonce), "d": b64(ct)}


def new_token():
    return "".join(secrets.choice(ALPHA) for _ in range(TOKLEN))


def file_id(tok):
    """Ten file = SHA-256(token). Khong the dao nguoc ra token."""
    return hashlib.sha256(tok.encode("utf-8")).hexdigest()[:40]


# --- Mo phieu bang so dien thoai ba/me ---
PHONE_DOMAIN = "sdt:"


def norm_phone(raw):
    """Chuan hoa SĐT VN ve dang 0xxxxxxxxx (10 so)."""
    d = re.sub(r"\D", "", str(raw or ""))
    if d.startswith("84") and len(d) >= 11:
        d = "0" + d[2:]
    elif len(d) == 9:
        d = "0" + d
    return d if re.fullmatch(r"0\d{9}", d) else ""


def phone_file_id(phone):
    """Ten file rieng cho SĐT, khong lo so trong duong dan."""
    return hashlib.sha256((PHONE_DOMAIN + phone).encode("utf-8")).hexdigest()[:40]


def plain_name(s):
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = s.replace("đ", "d").replace("Đ", "D")
    return re.sub(r"\s+", " ", s).strip().lower()


def load_phones(repo):
    p = os.path.join(repo, "danhba-private.js")
    if not os.path.exists(p):
        print("CANH BAO: khong thay danhba-private.js -> khong tao duoc phieu theo SĐT")
        return {}
    txt = open(p, encoding="utf-8").read()
    m = re.search(r"const\s+PHONES\s*=\s*(\{.*\});", txt, re.S)
    if not m:
        print("CANH BAO: khong doc duoc PHONES trong danhba-private.js")
        return {}
    return json.loads(m.group(1))


def load_data(repo):
    txt = open(os.path.join(repo, "data.js"), encoding="utf-8").read()
    m = re.search(r"const DATA\s*=\s*(\{.*?\});", txt, re.S)
    if not m:
        sys.exit("Khong doc duoc DATA trong data.js")
    return json.loads(m.group(1))


def build_payload(row, rounds, gk, token, has_photo):
    payload = {
        "sbd": row["sbd"],
        "hoten": row["hoten"],
        "namhoc": "2026-2027",
        "photo": ("p/img/%s.jpg" % file_id(token)) if has_photo else None,
        "rounds": [],
        "gk1": None,
        "avg": {},
    }

    for lan in rounds:
        rec = None
        for h in row["_byLan"].get(lan, []):
            rec = h
            break
        if rec is None:
            payload["rounds"].append({"lan": lan, "toan": None, "hoa": None,
                                      "sinh": None, "van": None, "b00": None})
        else:
            payload["rounds"].append({
                "lan": lan,
                "toan": rec.get("toan"),
                "hoa": rec.get("hoa"),
                "sinh": rec.get("sinh"),
                "van": rec.get("van"),
                "b00": rec.get("b00"),
            })

    b00s = [r["b00"] for r in payload["rounds"] if r["b00"] is not None]
    if b00s:
        payload["avg"]["b00"] = round(sum(b00s) / len(b00s), 2)

    if gk:
        payload["gk1"] = {
            k: gk.get(k) for k in
            ["toan", "ly", "anh", "van", "su", "dia", "hoa", "sinh",
             "tin", "ktpl", "gdqp", "b00", "tong", "so_mon"]
        }
    return payload


LINKS_CSS = """
:root{--ink:#16213A;--mut:#5B6B8C;--line:#E6E8F0;--indigo:#4F46E5;--violet:#7C3AED}
*{box-sizing:border-box}
body{margin:0;padding:22px 14px 60px;font-family:'Be Vietnam Pro',system-ui,'Segoe UI',sans-serif;
background:#F6F7FB;color:var(--ink);line-height:1.5}
.w{max-width:900px;margin:0 auto}
h1{font-size:20px;margin:0 0 4px;letter-spacing:-.3px}
.sub{font-size:13px;color:var(--mut);margin-bottom:16px}
.warn{background:#FEF3C7;border:1px solid #FCD34D;border-radius:12px;padding:11px 14px;
font-size:12.5px;color:#92400E;font-weight:600;margin-bottom:18px}
.tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.tools input{flex:1;min-width:180px;padding:10px 13px;border:1.5px solid var(--line);
border-radius:11px;font-family:inherit;font-size:14px}
.tools button{padding:10px 16px;border:0;border-radius:11px;cursor:pointer;font-weight:800;
font-family:inherit;font-size:13.5px;color:#fff;background:linear-gradient(135deg,#0068FF,#4F46E5)}
.row{background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 15px;
margin-bottom:9px;box-shadow:0 4px 14px rgba(22,33,58,.05)}
.row .hd{display:flex;align-items:center;gap:9px;margin-bottom:8px}
.row .nm{font-weight:800;font-size:14.5px}
.row .sb{font-size:11.5px;color:var(--mut);font-weight:700;background:#F2F3F9;
border-radius:999px;padding:2px 9px}
.row .tk{font-size:10.5px;color:#94A3B8;font-family:ui-monospace,Consolas,monospace;margin-left:auto}
.row .lk{font-size:11.5px;word-break:break-all;color:var(--indigo);font-weight:600;
background:#F7F8FC;border:1px solid var(--line);border-radius:9px;padding:8px 10px}
.row .ph{font-size:11.5px;color:#475569;font-weight:700;margin-top:6px;letter-spacing:.02em}
.row .bt{display:flex;gap:7px;margin-top:8px}
.row .bt button{flex:1;padding:8px;border:1.5px solid var(--line);background:#fff;
border-radius:9px;cursor:pointer;font-family:inherit;font-weight:800;font-size:12px;color:var(--ink)}
.row .bt button:hover{border-color:var(--indigo);color:var(--indigo)}
.foot{text-align:center;font-size:11.5px;color:var(--mut);margin-top:24px}
"""

LINKS_JS = """
function cp(txt,btn){
  navigator.clipboard.writeText(txt).then(function(){
    var o=btn.textContent;btn.textContent='\\u0110\\u00e3 copy';
    setTimeout(function(){btn.textContent=o;},1200);
  }).catch(function(){
    var ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);
    ta.select();document.execCommand('copy');ta.remove();
    var o=btn.textContent;btn.textContent='\\u0110\\u00e3 copy';
    setTimeout(function(){btn.textContent=o;},1200);
  });
}
function filter(){
  var q=(document.getElementById('q').value||'').toLowerCase().trim();
  document.querySelectorAll('.row').forEach(function(r){
    r.style.display=(!q||r.getAttribute('data-k').indexOf(q)>=0)?'':'none';
  });
}
"""


def write_links(repo, items):
    rows = []
    for it in items:
        url = it["url"]
        site = SITE.rstrip("/")
        zalo = (
            "Kính gửi anh/chị phụ huynh em {ten} (lớp 12A10),\n"
            "Tôi gửi anh/chị phiếu điểm điện tử của em. Anh/chị mở bằng một trong hai cách:\n"
            "1) Bấm liên kết: {url}\n"
            "2) Vào {site} rồi nhập số điện thoại của anh/chị (số đã đăng ký với GVCN).\n"
            "Phiếu chỉ mở được điểm của em {ten}, không xem được của học sinh khác.\n"
            "Trân trọng!\nGVCN lớp 12A10"
        ).format(ten=it["hoten"], url=url, site=site)
        zalo_js = json.dumps(zalo, ensure_ascii=False)
        phones = " • ".join(it.get("phones") or []) or "chưa có"
        rows.append(
            '<div class="row" data-k="%s">'
            '<div class="hd"><span class="nm">%s</span><span class="sb">SBD %s</span>'
            '<span class="tk">%s</span></div>'
            '<div class="lk">%s</div>'
            '<div class="ph">SĐT mở phiếu: %s</div>'
            '<div class="bt">'
            '<button onclick="cp(%s,this)">Copy link</button>'
            '<button onclick="cp(%s,this)">Copy tin Zalo</button>'
            '</div></div>'
            % (
                (it["hoten"] + " " + it["sbd"]).lower(),
                it["hoten"], it["sbd"], it["token"],
                url, phones,
                json.dumps(url, ensure_ascii=False),
                zalo_js,
            )
        )

    html = """<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Link phiếu điểm từng phụ huynh — 12A10</title>
<style>%s</style></head>
<body><div class="w">
<h1>Link phiếu điểm riêng từng phụ huynh</h1>
<div class="sub">Lớp 12A10 — %d học sinh. Phụ huynh mở bằng link riêng, hoặc vào trang chủ nhập SĐT ba/mẹ đã đăng ký.</div>
<div class="warn">⚠️ TRANG NÀY CHỨA TOÀN BỘ TOKEN — chỉ để trên máy thầy, KHÔNG đẩy lên GitHub.
File đã nằm trong .gitignore.</div>
<div class="tools">
<input id="q" placeholder="Tìm tên hoặc SBD…" oninput="filter()">
<button onclick="cp(Array.from(document.querySelectorAll('.lk')).map(function(e){return e.textContent;}).join('\\n'),this)">Copy tất cả link</button>
</div>
%s
<div class="foot">Sinh tu build_parent.py • Không commit file này lên GitHub</div>
</div><script>%s</script></body></html>
""" % (LINKS_CSS, len(items), "\n".join(rows), LINKS_JS)

    out = os.path.join(repo, "phu-huynh-links.html")
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rebuild", action="store_true",
                    help="Giu token cu, chi cap nhat du lieu")
    args = ap.parse_args()

    repo = repo_dir()
    data = load_data(repo)

    lans = [k for k in data.keys() if k.startswith("Lần ")]
    lans.sort(key=lambda s: int(re.search(r"\d+", s).group()))
    gk_rows = data.get("Giữa kì 1") or []

    # roster theo Lan moi nhat
    base = data[lans[-1]]
    roster = {r["sbd"]: r["hoten"] for r in base if r.get("sbd")}

    # SĐT ba/me -> moi so mo duoc phieu cua dung em do
    phones_by_name = load_phones(repo)
    phones_by_sbd = {}
    for sbd, name in roster.items():
        rec = phones_by_name.get(plain_name(name), {}) or {}
        lst = []
        for k in ("cha", "me"):
            p = norm_phone(rec.get(k))
            if p and p not in lst:
                lst.append(p)
        phones_by_sbd[sbd] = lst

    owner = {}
    for sbd in sorted(phones_by_sbd):
        for p in phones_by_sbd[sbd]:
            if p in owner and owner[p] != sbd:
                print("  ! SĐT %s trung: giu %s, bo o %s" % (p, owner[p], sbd))
            else:
                owner[p] = sbd
    for sbd in phones_by_sbd:
        phones_by_sbd[sbd] = [p for p in phones_by_sbd[sbd] if owner[p] == sbd]
    missing = [sbd for sbd in sorted(roster) if not phones_by_sbd[sbd]]
    if missing:
        print("  ! %d em chua co SĐT: %s" % (len(missing), ", ".join(missing)))

    # tokens
    tok_path = os.path.join(repo, "tokens-private.json")
    tokens = {}
    if args.rebuild and os.path.exists(tok_path):
        tokens = json.load(open(tok_path, encoding="utf-8"))
    used = set(tokens.values())
    for sbd in roster:
        if sbd not in tokens or not re.fullmatch(r"[a-z0-9]{%d}" % TOKLEN, tokens.get(sbd, "")):
            t = new_token()
            while t in used:
                t = new_token()
            used.add(t)
            tokens[sbd] = t

    # thu muc
    ddir = os.path.join(repo, "p", "data")
    idir = os.path.join(repo, "p", "img")
    os.makedirs(ddir, exist_ok=True)
    os.makedirs(idir, exist_ok=True)

    # don file cu cua token/SĐT khong con dung
    valid = {file_id(t) for t in tokens.values()}
    valid |= {phone_file_id(p) for p in owner}
    for f in os.listdir(ddir):
        if f.endswith(".json") and f[:-5] not in valid:
            os.remove(os.path.join(ddir, f))
    for f in os.listdir(idir):
        if f.endswith(".jpg") and f[:-4] not in valid:
            os.remove(os.path.join(idir, f))

    items = []
    total = 0
    for sbd in sorted(roster):
        name = roster[sbd]

        by_lan = {}
        for lan in lans:
            by_lan[lan] = [h for h in data[lan] if h.get("sbd") == sbd]

        gk = next((h for h in gk_rows if h.get("sbd") == sbd), None)

        tok = tokens[sbd]

        src_photo = os.path.join(repo, "photos", sbd + ".jpg")
        has_photo = os.path.exists(src_photo)
        if has_photo:
            dst = os.path.join(idir, file_id(tok) + ".jpg")
            shutil.copyfile(src_photo, dst)

        payload = build_payload(
            {"sbd": sbd, "hoten": name, "_byLan": by_lan},
            lans, gk, tok, has_photo
        )

        blob = encrypt(tok, payload)
        out = os.path.join(ddir, file_id(tok) + ".json")
        with open(out, "w", encoding="utf-8", newline="\n") as f:
            json.dump(blob, f, ensure_ascii=False, separators=(",", ":"))
        total += os.path.getsize(out)

        # them ban mo bang SĐT (moi so mot file, khoa = chinh so do)
        for p in phones_by_sbd.get(sbd, []):
            pblob = encrypt(p, payload)
            pout = os.path.join(ddir, phone_file_id(p) + ".json")
            with open(pout, "w", encoding="utf-8", newline="\n") as f:
                json.dump(pblob, f, ensure_ascii=False, separators=(",", ":"))
            total += os.path.getsize(pout)

        items.append({
            "sbd": sbd, "hoten": name, "token": tok,
            "phones": phones_by_sbd.get(sbd, []),
            "url": SITE + "xem-diem.html#" + tok,
        })

    json.dump(tokens, open(tok_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    links = write_links(repo, items)

    n_photo = len([f for f in os.listdir(idir) if f.endswith(".jpg")])
    print("OK: %d hoc sinh" % len(items))
    print("  p/data/*.json : %d file, %d KB" % (len(os.listdir(ddir)), total // 1024))
    print("  p/img/*.jpg   : %d anh" % n_photo)
    print("  mo bang SĐT   : %d so (moi so 1 phieu rieng)" % len(owner))
    print("  token         : %s" % tok_path)
    print("  link page     : %s" % links)
    print()
    print("Vi du link:")
    for it in items[:3]:
        print("  %-22s %s" % (it["hoten"], it["url"]))


if __name__ == "__main__":
    main()

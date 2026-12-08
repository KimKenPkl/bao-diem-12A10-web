#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ma hoa toan bo bang diem 12A10 -> gv/data.json (AES-256-GCM, khoa = PBKDF2-SHA256).

- Mat khau luu o giao-vien-private.txt (KHONG push - da nam trong .gitignore).
- Trang index.html tai gv/data.json, hoi mat khau, giai ma ngay trong trinh duyet.
- Public repo khong con ten/SDT/diem plaintext.

Chay:
  python build_teacher.py              # tao mat khau neu chua co, giu mat khau cu
  python build_teacher.py --new-pass   # doi mat khau moi (link PH khong doi)
"""
import argparse
import base64
import glob
import json
import os
import re
import secrets
import sys

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITER = 250_000
PASS_FILE = "giao-vien-private.txt"
OUT_DIR = "gv"
OUT_FILE = os.path.join(OUT_DIR, "data.json")
ALPHA = "abcdefghjkmnpqrstuvwxyz23456789"


def repo_dir():
    hits = glob.glob(r"D:\01*\N*m h*c 2026-2027\bao-diem-12A10-web")
    if not hits:
        sys.exit("Khong tim thay thu muc repo bao-diem-12A10-web")
    return hits[0]


def b64(b):
    return base64.b64encode(b).decode("ascii")


def derive_key(pw, salt):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER)
    return kdf.derive(pw.encode("utf-8"))


def encrypt(pw, payload):
    salt = secrets.token_bytes(16)
    nonce = secrets.token_bytes(12)
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ct = AESGCM(derive_key(pw, salt)).encrypt(nonce, raw, None)
    return {"v": 1, "it": ITER, "s": b64(salt), "n": b64(nonce), "d": b64(ct)}


def load_data(repo):
    txt = open(os.path.join(repo, "data.js"), encoding="utf-8").read()
    m = re.search(r"const DATA\s*=\s*(\{.*?\});", txt, re.S)
    if not m:
        sys.exit("Khong doc duoc DATA trong data.js")
    return json.loads(m.group(1))


def load_phones(repo):
    fp = os.path.join(repo, "danhba-private.js")
    if not os.path.exists(fp):
        return None
    txt = open(fp, encoding="utf-8").read()
    m = re.search(r"const PHONES\s*=\s*(\{.*\})\s*;", txt, re.S)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except Exception:
        return None


def get_pass(repo, new=False):
    fp = os.path.join(repo, PASS_FILE)
    if os.path.exists(fp) and not new:
        for line in open(fp, encoding="utf-8"):
            if line.startswith("MAT KHAU:"):
                return line.split(":", 1)[1].strip()
    pw = "".join(secrets.choice(ALPHA) for _ in range(16))
    with open(fp, "w", encoding="utf-8") as f:
        f.write("MAT KHAU GIAO VIEN - bao-diem-12A10\n")
        f.write("MAT KHAU: %s\n\n" % pw)
        f.write("Doi mat khau: python build_teacher.py --new-pass\n")
        f.write("File nay KHONG duoc push (da nam trong .gitignore).\n")
    return pw


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--new-pass", action="store_true",
                    help="Sinh mat khau moi (ghi de giao-vien-private.txt)")
    args = ap.parse_args()

    repo = repo_dir()
    os.chdir(repo)

    pw = get_pass(repo, args.new_pass)
    data = load_data(repo)
    phones = load_phones(repo)

    payload = {"data": data, "phones": phones}
    enc = encrypt(pw, payload)

    os.makedirs(OUT_DIR, exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(enc, f, ensure_ascii=False, separators=(",", ":"))

    rounds = [k for k in data if k.startswith("Lần ")]
    n_hs = len(data.get("Lần 10") or next((v for v in data.values() if isinstance(v, list)), []))
    print("OK  -> %s  (%d bytes)" % (OUT_FILE, os.path.getsize(OUT_FILE)))
    print("PBKDF2-SHA256: %d vong" % ITER)
    print("Du lieu: %d dot, %d hoc sinh, SDT: %s"
          % (len(rounds), n_hs, "co" if phones else "khong"))
    print("MAT KHAU GIAO VIEN: %s" % pw)


if __name__ == "__main__":
    main()

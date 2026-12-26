import os
from flask import Flask, jsonify

app = Flask(__name__)

RITUALS = [
    {"name": "The Royal Xtasy Signature", "duration": "90 minutes", "category": "Massage"},
    {"name": "Aromatherapy Reset", "duration": "60 minutes", "category": "Massage"},
    {"name": "Couples' Escape", "duration": "90 minutes", "category": "Couples"},
    {"name": "Radiance Ritual", "duration": "75 minutes", "category": "Body care"},
]


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "royal-xtasy-spa"})


@app.get("/api/rituals")
def rituals():
    return jsonify({"rituals": RITUALS})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("FLASK_PORT", "5001")), debug=False)

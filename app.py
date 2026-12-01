
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from groq import Groq
from knowledge_base import UNIVERSITY_NAME, UNIVERSITY_INFORMATION
import os

load_dotenv()

app = Flask(
    __name__,
    static_folder="templates/static",
    template_folder="templates"
)

api_key = os.getenv("GROQ_API_KEY")
client = Groq(api_key=api_key) if api_key else None


# Prepare university information for the AI
knowledge_text = "\n".join(
    [
        f"Topic: {item['topic']}\n"
        f"Question: {item['question']}\n"
        f"Answer: {item['answer']}"
        for item in UNIVERSITY_INFORMATION
    ]
)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():
    if client is None:
        return jsonify({"error": "Groq API key is missing."}), 500

    try:
        data = request.get_json()
        user_message = data.get("message", "").strip()

        if not user_message:
            return jsonify({"error": "Please enter a message."}), 400

        
        history = data.get("history", [])

        messages = [
            {
                "role": "system",
                "content": (
                    f"You are the Smart Campus Assistant for {UNIVERSITY_NAME}.\n\n"
                    "Use the following university information to answer questions:\n"
                    f"{knowledge_text}\n\n"
                    "Answer politely and clearly. Use conversation history "
                    "to understand follow-up questions. Use only supplied "
                    "information for university-specific facts. Do not "
                    "invent fees, admission rules, dates, or policies. "
                    "If information is unavailable, say so and direct "
                    "the student to the official university website."
                )
            }
        ]

        for item in history[-10:]:
            if (
                isinstance(item, dict)
                and item.get("role") in ["user", "assistant"]
                and isinstance(item.get("content"), str)
            ):
                messages.append({
                    "role": item["role"],
                    "content": item["content"][:2000]
                })

        messages.append({
            "role": "user",
            "content": user_message
        })

        response = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=messages
        )


        answer = response.choices[0].message.content
        return jsonify({"reply": answer})

    except Exception as e:
        print("Chat error:", e)
        return jsonify({"error": "Something went wrong. Please try again."}), 500


if __name__ == "__main__":
    app.run(debug=True)





import os
from dotenv import load_dotenv
from groq import Groq

# Load API key from .env
load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    print("Error: Groq API key not found!")
else:
    try:
        client = Groq(api_key=api_key)

        response = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {
                    "role": "user",
                    "content": "Hello! Introduce yourself as a Smart Campus Assistant."
                }
            ]
        )

        print("\nGroq Connection Successful!")
        print("\nChatbot Response:")
        print(response.choices[0].message.content)

    except Exception as e:
        print("\nConnection Error:")
        print(e)


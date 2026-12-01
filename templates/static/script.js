
const sendButton = document.getElementById("send-btn");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");


function formatMessage(text) {
    let safeText = String(text).replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });

    // Format bold text
    safeText = safeText.replace(
        /\*\*(.*?)\*\*/g,
        "<strong>$1</strong>"
    );

    // Make HTTP and HTTPS links clickable
    safeText = safeText.replace(
        /(https?:\/\/[^\s<]+)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    );

    // Preserve line breaks
    return safeText.replace(/\n/g, "<br>");
}


const clearChatButton = document.getElementById("clear-chat-btn");

const STORAGE_KEY = "mriirsChatHistory";

// Display the beautiful welcome card
function showWelcomeCard() {
    chatBox.innerHTML = `
        <div class="message bot welcome-message">
            <div class="welcome-icon">🎓</div>
            <div class="welcome-label">YOUR CAMPUS AI ASSISTANT</div>
            <h3>Welcome to MRIIRS! 👋</h3>
            <p>
                Your smart companion for everything campus-related.
                I am here to make your university journey easier.
            </p>
            <p>
                Ask me about admissions, courses, examinations,
                student services and campus facilities.
            </p>
            <div class="welcome-note">
                ✨ How can I help you today?
            </div>
        </div>
    `;
}

// Save chat messages
function saveChatHistory() {
    const messages = [];

    document.querySelectorAll("#chat-box .message").forEach(function(message) {
        if (!message.classList.contains("welcome-message")) {
            messages.push({
                text: message.textContent,
                sender: message.classList.contains("user") ? "user" : "bot"
            });
        }
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

// Load previous chat messages
function loadChatHistory() {
    const savedMessages = localStorage.getItem(STORAGE_KEY);

    if (!savedMessages) {
        showWelcomeCard();
        return;
    }

    try {
        const messages = JSON.parse(savedMessages);

        if (!Array.isArray(messages) || messages.length === 0) {
            showWelcomeCard();
            return;
        }

        chatBox.innerHTML = "";

        messages.forEach(function(message) {
            addMessage(message.text, message.sender);
        });

    } catch (error) {
        localStorage.removeItem(STORAGE_KEY);
        showWelcomeCard();
    }
}

// Add a message to the chat
function addMessage(message, sender) {
    const messageDiv = document.createElement("div");

    messageDiv.classList.add("message", sender);
    messageDiv.textContent = message;

    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    return messageDiv;
}

// Send message to the chatbot
async function sendMessage() {
    const message = userInput.value.trim();

    if (message === "" || sendButton.disabled) {
        return;
    }

const history = Array.from(chatBox.querySelectorAll(".message"))
    .filter(function(item) {
        return !item.classList.contains("welcome-message") &&
               !item.classList.contains("typing");
    })
    .map(function(item) {
        return {
            role: item.classList.contains("user") ? "user" : "assistant",
            content: item.textContent.trim()
        };
    })
    .slice(-10);

    addMessage(message, "user");
    saveChatHistory();

    userInput.value = "";

    sendButton.disabled = true;
    sendButton.textContent = "Sending...";

    const typingDiv = addMessage("Assistant is typing...", "bot");
    typingDiv.classList.add("typing");

    try {
        const response = await fetch("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
    message: message,
    history: history
})
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to get a response.");
        }

        typingDiv.innerHTML = formatMessage(data.reply);

// Create feedback section
const feedbackDiv = document.createElement("div");
feedbackDiv.className = "feedback-section";

const feedbackText = document.createElement("span");
feedbackText.textContent = "Was this answer helpful?";

const yesButton = document.createElement("button");
yesButton.textContent = "👍 Helpful";
yesButton.className = "feedback-btn";

const noButton = document.createElement("button");
noButton.textContent = "👎 Not helpful";
noButton.className = "feedback-btn";

feedbackDiv.appendChild(feedbackText);
feedbackDiv.appendChild(yesButton);
feedbackDiv.appendChild(noButton);

typingDiv.appendChild(feedbackDiv);

// Save student's feedback
function recordFeedback(choice) {
    const feedback = JSON.parse(
        localStorage.getItem("mriirsFeedback") || "[]"
    );

    feedback.push({
        answer: data.reply,
        rating: choice,
        date: new Date().toISOString()
    });

    localStorage.setItem(
        "mriirsFeedback",
        JSON.stringify(feedback)
    );

    feedbackText.textContent = "Thank you for your feedback!";

    yesButton.disabled = true;
    noButton.disabled = true;
}

yesButton.addEventListener("click", function() {
    recordFeedback("Helpful");
});

noButton.addEventListener("click", function() {
    recordFeedback("Not helpful");
}); 
        typingDiv.classList.remove("typing");

    } catch (error) {
        typingDiv.textContent = error.message;
        typingDiv.classList.remove("typing");

    } finally {
        saveChatHistory();

        sendButton.disabled = false;
        sendButton.textContent = "Send ➤";

        userInput.focus();
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}

// Send button
sendButton.addEventListener("click", sendMessage);

// Press Enter to send
userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});

// Quick question buttons
document.querySelectorAll(".suggestion-btn").forEach(function(button) {
    button.addEventListener("click", function() {
        userInput.value = button.textContent.trim();
        sendMessage();
    });
});

// Clear chat button
clearChatButton.addEventListener("click", function() {
    localStorage.removeItem(STORAGE_KEY);
    showWelcomeCard();
});

// Load chat when page opens
loadChatHistory();

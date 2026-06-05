(function () {
  // Prevent multiple injections
  if (window.__MyChatWidgetLoaded__) return;
  window.__MyChatWidgetLoaded__ = true;

  const config = window.MyChatWidgetConfig || {};
  const theme = config.theme || {};
  const chat = config.chat || {};

  // Default fallbacks
  const primaryColor = theme.primaryColor || '#4F46E5';
  const position = theme.position === 'bottom-left' ? '20px' : 'auto';
  const rightPos = theme.position === 'bottom-left' ? 'auto' : '20px';

  class ChatWidget extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.isOpen = false;
    }

    connectedCallback() {
      this.render();
      this.attachEvents();
      this.sessionId = crypto.randomUUID ? crypto.randomUUID() : 'session-' + Date.now();
    }

    render() {
      this.shadowRoot.innerHTML = `
        <style>
          :host {
            --primary: ${primaryColor};
            --bg: ${theme.backgroundColor || '#ffffff'};
            --text: ${theme.textColor || '#1f2937'};
            --radius: ${theme.borderRadius || '12px'};
            all: initial; /* Reset inherited styles */
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          }

          /* Toggle Button */
          .chat-toggle {
            position: fixed;
            bottom: 20px;
            right: ${rightPos};
            left: ${position};
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: var(--primary);
            color: white;
            border: none;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 99999;
            transition: transform 0.2s ease;
          }
          .chat-toggle:hover { transform: scale(1.05); }
          .chat-toggle svg { width: 28px; height: 28px; fill: currentColor; }

          /* Chat Window */
          .chat-window {
            position: fixed;
            bottom: 90px;
            right: ${rightPos};
            left: ${position};
            width: 350px;
            max-width: calc(100vw - 40px);
            height: 500px;
            max-height: calc(100vh - 120px);
            background: var(--bg);
            border-radius: var(--radius);
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            display: flex;
            flex-direction: column;
            z-index: 99998;
            opacity: 0;
            transform: translateY(20px) scale(0.95);
            pointer-events: none;
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
            border: 1px solid rgba(0,0,0,0.05);
          }

          .chat-window.open {
            opacity: 1;
            transform: translateY(0) scale(1);
            pointer-events: all;
          }

          /* Header */
          .chat-header {
            background: var(--primary);
            color: white;
            padding: 16px;
            border-radius: var(--radius) var(--radius) 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 600;
          }
          .close-btn {
            background: none;
            border: none;
            color: white;
            cursor: pointer;
            padding: 4px;
          }

          /* Messages Area */
          .chat-messages {
            flex: 1;
            overflow-y: auto;
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            background: #f9fafb;
          }

          .message {
            max-width: 80%;
            padding: 10px 14px;
            border-radius: 12px;
            font-size: 14px;
            line-height: 1.4;
            color: var(--text);
          }

          .message.bot {
            background: white;
            align-self: flex-start;
            border-bottom-left-radius: 4px;
            box-shadow: 0 1px 2px rgba(0,0,0,0.05);
          }

          .message.user {
            background: var(--primary);
            color: white;
            align-self: flex-end;
            border-bottom-right-radius: 4px;
          }

          /* Input Area */
          .chat-input-area {
            padding: 12px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            gap: 8px;
            background: var(--bg);
            border-radius: 0 0 var(--radius) var(--radius);
          }

          .chat-input {
            flex: 1;
            padding: 10px 14px;
            border: 1px solid #d1d5db;
            border-radius: 20px;
            font-size: 14px;
            outline: none;
            color: var(--text);
            background: white;
          }
          .chat-input:focus { border-color: var(--primary); }

          .send-btn {
            background: var(--primary);
            color: white;
            border: none;
            border-radius: 50%;
            width: 36px;
            height: 36px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: opacity 0.2s;
          }
          .send-btn:hover { opacity: 0.9; }
          .send-btn svg { width: 18px; height: 18px; fill: currentColor; }

            .typing-indicator {
                display: flex;
                gap: 4px;
                padding: 12px 16px !important;
                width: fit-content;
              }
              .typing-indicator .dot {
                width: 8px;
                height: 8px;
                background: #9ca3af;
                border-radius: 50%;
                animation: bounce 1.4s infinite ease-in-out both;
              }
              .typing-indicator .dot:nth-child(1) { animation-delay: -0.32s; }
              .typing-indicator .dot:nth-child(2) { animation-delay: -0.16s; }
              
              @keyframes bounce {
                0%, 80%, 100% { transform: scale(0); }
                40% { transform: scale(1); }
              }
              
              .chat-input:disabled {
                background: #f3f4f6;
                cursor: not-allowed;
                opacity: 0.7;
              }
        </style>

        <!-- Toggle Button -->
        <button class="chat-toggle" aria-label="Open chat">
          <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
        </button>

        <!-- Chat Window -->
        <div class="chat-window">
          <div class="chat-header">
            <span>${chat.title || 'Chat'}</span>
            <button class="close-btn" aria-label="Close chat">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div class="chat-messages">
            <div class="message bot">${chat.welcomeMessage || 'Hello!'}</div>
          </div>
          <form class="chat-input-area">
            <input type="text" class="chat-input" placeholder="${chat.placeholder || 'Type a message...'}" />
            <button type="submit" class="send-btn" aria-label="Send message">
              <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </form>
        </div>
      `;
    }

    attachEvents() {
      const toggleBtn = this.shadowRoot.querySelector('.chat-toggle');
      const closeBtn = this.shadowRoot.querySelector('.close-btn');
      const chatWindow = this.shadowRoot.querySelector('.chat-window');
      const form = this.shadowRoot.querySelector('.chat-input-area');
      const input = this.shadowRoot.querySelector('.chat-input');
      const messagesContainer = this.shadowRoot.querySelector('.chat-messages');

      const toggleChat = () => {
        this.isOpen = !this.isOpen;
        chatWindow.classList.toggle('open', this.isOpen);
        if (this.isOpen) setTimeout(() => input.focus(), 100);
      };

      toggleBtn.addEventListener('click', toggleChat);
      closeBtn.addEventListener('click', toggleChat);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;

        // 1. Display user message immediately
        this.appendMessage(text, 'user');
        input.value = '';
        
        // 2. Disable input while waiting for response
        input.disabled = true;
        this.showTypingIndicator(true);

        try {
          // 3. Send to your backend server
          const response = await fetch(config.apiUrl || 'https://your-api.com/api/chat', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${config.apiKey}` // Secure your endpoint
            },
            body: JSON.stringify({
              message: text,
              sessionId: this.sessionId,
              siteUrl: window.location.href // Helpful for knowing which site the chat is on
            })
          });

          if (!response.ok) throw new Error('Network response was not ok');

          const data = await response.json();

          // 4. Display server response
          this.showTypingIndicator(false);
          this.appendMessage(data.reply || data.message || 'Sorry, I didn\'t understand that.', 'bot');

        } catch (error) {
          console.error('Chat API Error:', error);
          this.showTypingIndicator(false);
          this.appendMessage('Sorry, we are having trouble connecting right now. Please try again later.', 'bot');
        } finally {
          // Re-enable input
          input.disabled = false;
          input.focus();
        }
      });
    }

    appendMessage(text, sender) {
      const messagesContainer = this.shadowRoot.querySelector('.chat-messages');
      const msgDiv = document.createElement('div');
      msgDiv.className = `message ${sender}`;
      msgDiv.textContent = text; // textContent prevents XSS attacks
      messagesContainer.appendChild(msgDiv);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    showTypingIndicator(show) {
      const messagesContainer = this.shadowRoot.querySelector('.chat-messages');
      let typingDiv = this.shadowRoot.querySelector('.typing-indicator');

      if (show) {
        if (!typingDiv) {
          typingDiv = document.createElement('div');
          typingDiv.className = 'message bot typing-indicator';
          typingDiv.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
          messagesContainer.appendChild(typingDiv);
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
      } else {
        if (typingDiv) typingDiv.remove();
      }
    }
  }

  // Define the custom element and append to body
  if (!customElements.get('embedded-chat-widget')) {
    customElements.define('embedded-chat-widget', ChatWidget);
  }
  
  const widget = document.createElement('embedded-chat-widget');
  document.body.appendChild(widget);

})();
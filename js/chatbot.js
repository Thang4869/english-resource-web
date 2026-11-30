import { initializeChatbot, toggleChat } from './chatbot/chatbot-launcher.js';

window.toggleChat = toggleChat;

document.addEventListener('DOMContentLoaded', initializeChatbot);

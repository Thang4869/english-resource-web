import { CHATBOT_CONFIG, CHATBOT_SUGGESTIONS, CHATBOT_INTENTS, chatbotState } from './chatbot-config.js';

export function getChatbotElements() {
    return {
        robot: document.getElementById('draggableRobot'),
        button: document.getElementById('chatBubbleBtn'),
        box: document.getElementById('chatBox'),
        messages: document.getElementById('chatMessages'),
        input: document.getElementById('chatInput'),
        form: document.getElementById('chatForm'),
        closeButton: document.querySelector('#chatBox .chat-close-btn')
    };
}

export function normalizeChatText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .toLowerCase()
        .trim();
}

export function isReducedMotionEnabled() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function appendChatMessage(container, message, type = 'bot') {
    if (!container) return null;

    const element = document.createElement('div');

    element.className = type === 'user'
        ? 'chat-message chat-message-user'
        : 'chat-message chat-message-bot';

    element.textContent = String(message ?? '');
    element.dataset.messageType = type;

    container.appendChild(element);
    container.scrollTop = container.scrollHeight;

    return element;
}

export function appendChatTypingIndicator(container) {
    if (!container) return null;

    const indicator = document.createElement('div');

    indicator.className = 'chat-typing-indicator';
    indicator.setAttribute('role', 'status');
    indicator.setAttribute('aria-label', 'Trợ lý đang soạn câu trả lời');
    indicator.innerHTML = '<span></span><span></span><span></span>';

    container.appendChild(indicator);
    container.scrollTop = container.scrollHeight;

    return indicator;
}

export function getAvailableResources() {
    if (typeof resourcesData === 'undefined' || !Array.isArray(resourcesData)) {
        return [];
    }

    return resourcesData.filter((resource) =>
        resource &&
        resource.id !== undefined &&
        typeof resource.title === 'string' &&
        resource.title.trim()
    );
}

export function findResourceIntent(message) {
    const normalized = normalizeChatText(message);

    return CHATBOT_INTENTS.find((intent) =>
        intent.keywords.some((keyword) =>
            normalized.includes(normalizeChatText(keyword))
        )
    ) || null;
}

export function scoreResource(resource, intent) {
    if (!intent) return 0;

    const title = normalizeChatText(resource.title);
    const category = normalizeChatText(resource.category);
    const description = normalizeChatText(resource.desc);

    return intent.terms.reduce((score, term) => {
        const keyword = normalizeChatText(term);

        if (title.includes(keyword)) score += 5;
        if (category.includes(keyword)) score += 4;
        if (description.includes(keyword)) score += 2;

        return score;
    }, 0);
}

export function getSuggestedResources(message) {
    const resources = getAvailableResources();

    if (!resources.length) return [];

    const intent = findResourceIntent(message);

    if (!intent) {
        return resources.slice(0, CHATBOT_CONFIG.maxSuggestions);
    }

    const ranked = resources
        .map((resource) => ({
            resource,
            score: scoreResource(resource, intent)
        }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score);

    return ranked.length
        ? ranked.slice(0, CHATBOT_CONFIG.maxSuggestions).map((item) => item.resource)
        : resources.slice(0, CHATBOT_CONFIG.maxSuggestions);
}

export function appendResourceSuggestions(container, message) {
    const resources = getSuggestedResources(message);

    if (!resources.length) {
        appendChatMessage(
            container,
            'Hiện chưa có dữ liệu tài liệu để gợi ý. Bạn có thể mở mục Resource để kiểm tra.'
        );
        return;
    }

    const wrapper = document.createElement('section');

    wrapper.className = 'chat-resource-list';
    wrapper.setAttribute('aria-label', 'Tài liệu được đề xuất');

    const heading = document.createElement('p');

    heading.className = 'chat-section-heading';
    heading.textContent = 'Tài liệu có thể phù hợp với bạn';

    wrapper.appendChild(heading);

    resources.forEach((resource) => {
        const card = document.createElement('button');

        card.type = 'button';
        card.className = 'chat-resource-card';

        const title = document.createElement('span');
        title.className = 'chat-resource-title';
        title.textContent = resource.title;

        const description = document.createElement('span');
        description.className = 'chat-resource-description';
        description.textContent =
            resource.desc || resource.category || 'Tài liệu học tập';

        const action = document.createElement('span');
        action.className = 'chat-resource-action';
        action.textContent = 'Mở tài liệu';

        card.append(title, description, action);

        card.addEventListener('click', () => {
            if (typeof openDocModal === 'function') {
                openDocModal(resource.id);
            } else {
                appendChatMessage(
                    container,
                    'Chức năng xem tài liệu hiện chưa sẵn sàng.'
                );
            }
        });

        wrapper.appendChild(card);
    });

    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
}

export function getChatbotReply(message) {
    const text = normalizeChatText(message);

    if (/^(hi|hello|hey|xin chao|chao|helo)\b/.test(text)) {
        return {
            text: 'Xin chào! Mình là HUFLIT Learning Robot. Bạn muốn tìm tài liệu hay luyện tập nội dung nào hôm nay?',
            showSuggestions: true
        };
    }

    if (/\b(quiz|kiem tra|test|trac nghiem|bai thi)\b/.test(text)) {
        return {
            text: 'Website hiện có bài Quiz gồm 5 câu hỏi. Bạn có thể mở trang Quiz để bắt đầu luyện tập.',
            action: {
                label: 'Mở trang Quiz',
                callback: () => {
                    if (typeof switchPage === 'function') switchPage('quiz');
                }
            }
        };
    }

    if (/\b(resource|tai lieu|document|hoc tieng anh|grammar|vocabulary|listening|speaking|reading|writing|ielts|toeic|pronunciation)\b/.test(text)) {
        return {
            text: 'Mình đã đối chiếu câu hỏi với kho tài liệu hiện có và chọn một số nội dung liên quan.',
            showResources: true
        };
    }

    if (/\b(cam on|thank|thanks)\b/.test(text)) {
        return {
            text: 'Rất vui được hỗ trợ bạn. Chúc bạn học tập hiệu quả!'
        };
    }

    if (/\b(ban la ai|who are you|robot)\b/.test(text)) {
        return {
            text: 'Mình là HUFLIT Learning Robot, trợ lý tra cứu tài liệu và hướng dẫn sử dụng các chức năng hiện có trên website.'
        };
    }

    if (/\b(help|giup|huong dan|co the lam gi)\b/.test(text)) {
        return {
            text: 'Mình có thể gợi ý tài liệu theo chủ đề, mở trang Quiz và hướng dẫn bạn tìm nội dung trong website.',
            showSuggestions: true
        };
    }

    if (/\b(home|trang chu)\b/.test(text)) {
        return {
            text: 'Bạn có thể quay lại trang chủ để xem giới thiệu và các lối tắt đến kho tài liệu, Quiz.',
            action: {
                label: 'Về trang chủ',
                callback: () => {
                    if (typeof switchPage === 'function') switchPage('home');
                }
            }
        };
    }

    return {
        text: 'Mình chưa xác định được chủ đề bạn muốn hỏi. Hãy thử nêu tên kỹ năng hoặc chức năng, ví dụ Grammar, Listening, IELTS, tài liệu hoặc Quiz.',
        showSuggestions: true
    };
}

export function appendChatAction(container, action) {
    if (!action || typeof action.callback !== 'function') return;

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'chat-action-button';
    button.textContent = action.label;

    button.addEventListener('click', action.callback);
    container.appendChild(button);
}

export function submitSuggestedMessage(message) {
    const { input, form } = getChatbotElements();

    if (!input || !form) return;

    input.value = message;

    if (typeof form.requestSubmit === 'function') {
        form.requestSubmit();
    } else {
        form.dispatchEvent(new Event('submit', {
            bubbles: true,
            cancelable: true
        }));
    }
}

export function appendChatSuggestions(container) {
    if (!container || container.querySelector('.chat-suggestion-list')) return;

    const wrapper = document.createElement('section');

    wrapper.className = 'chat-suggestion-list';
    wrapper.setAttribute('aria-label', 'Câu hỏi gợi ý');

    const heading = document.createElement('p');

    heading.className = 'chat-section-heading';
    heading.textContent = 'Bạn có thể bắt đầu bằng cách hỏi:';

    wrapper.appendChild(heading);

    CHATBOT_SUGGESTIONS.slice(0, CHATBOT_CONFIG.maxSuggestions)
        .forEach((suggestion) => {
            const button = document.createElement('button');

            button.type = 'button';
            button.className = 'chat-suggestion-chip';
            button.textContent = suggestion;

            button.addEventListener('click', () =>
                submitSuggestedMessage(suggestion)
            );

            wrapper.appendChild(button);
        });

    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
}

export function showChatbotResponse(message) {
    const { messages } = getChatbotElements();

    if (!messages) return;

    const reply = getChatbotReply(message);
    const typingIndicator = appendChatTypingIndicator(messages);

    const timer = window.setTimeout(() => {
        chatbotState.responseTimers.delete(timer);

        typingIndicator?.remove();

        appendChatMessage(messages, reply.text, 'bot');

        if (reply.showResources) {
            appendResourceSuggestions(messages, message);
        }

        if (reply.action) {
            appendChatAction(messages, reply.action);
        }

        if (reply.showSuggestions) {
            appendChatSuggestions(messages);
        }
    }, isReducedMotionEnabled() ? 0 : CHATBOT_CONFIG.typingDelay);

    chatbotState.responseTimers.add(timer);
}

export function handleChatSubmit(event) {
    event.preventDefault();

    const { input, messages } = getChatbotElements();

    if (!input || !messages) return;

    const message = input.value.trim();

    if (!message) return;

    appendChatMessage(messages, message, 'user');

    input.value = '';

    showChatbotResponse(message);
    input.focus();
}

/**
 * Move the panel outside the draggable launcher.
 * This prevents the panel from covering the launcher button.
 */
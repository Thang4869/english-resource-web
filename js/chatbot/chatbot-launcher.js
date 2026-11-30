import { CHATBOT_CONFIG, chatbotState } from './chatbot-config.js';
import { getChatbotElements, handleChatSubmit, appendChatSuggestions } from './chatbot-conversation.js';

export function detachChatPanel() {
    const { box } = getChatbotElements();

    if (!box || box.parentElement === document.body) return;

    document.body.appendChild(box);
}

/**
 * Position the panel inside the visible viewport.
 * The launcher and panel have independent stacking contexts.
 */
export function positionChatBox() {
    const { button, box } = getChatbotElements();

    if (!button || !box || box.hidden) return;

    const viewport = window.visualViewport;

    const viewportWidth = viewport?.width || window.innerWidth;
    const viewportHeight = viewport?.height || window.innerHeight;
    const offsetLeft = viewport?.offsetLeft || 0;
    const offsetTop = viewport?.offsetTop || 0;

    const gap = CHATBOT_CONFIG.edgeGap;

    const availableWidth = Math.max(1, viewportWidth - gap * 2);
    const availableHeight = Math.max(1, viewportHeight - gap * 2);

    const panelWidth = Math.min(
        CHATBOT_CONFIG.panelWidth,
        availableWidth
    );

    box.style.position = 'fixed';
    box.style.width = `${panelWidth}px`;
    box.style.maxWidth = `${availableWidth}px`;
    box.style.maxHeight = `${availableHeight}px`;
    box.style.left = `${offsetLeft + gap}px`;
    box.style.top = `${offsetTop + gap}px`;
    box.style.right = 'auto';
    box.style.bottom = 'auto';

    const panelRect = box.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();

    const width = Math.min(panelRect.width, availableWidth);
    const height = Math.min(panelRect.height, availableHeight);

    const minLeft = offsetLeft + gap;
    const maxLeft = offsetLeft + viewportWidth - width - gap;

    const minTop = offsetTop + gap;
    const maxTop = offsetTop + viewportHeight - height - gap;

    const centerX = buttonRect.left + buttonRect.width / 2;

    const candidates = [
        {
            left: centerX - width / 2,
            top: buttonRect.top - height - gap,
            side: 'top'
        },
        {
            left: centerX - width / 2,
            top: buttonRect.bottom + gap,
            side: 'bottom'
        },
        {
            left: buttonRect.left - width - gap,
            top: buttonRect.top + buttonRect.height / 2 - height / 2,
            side: 'left'
        },
        {
            left: buttonRect.right + gap,
            top: buttonRect.top + buttonRect.height / 2 - height / 2,
            side: 'right'
        }
    ];

    const position = candidates.find((candidate) =>
        candidate.left >= minLeft &&
        candidate.left + width <= maxLeft + width &&
        candidate.top >= minTop &&
        candidate.top + height <= maxTop + height
    );

    const selected = position || {
        left: Math.max(minLeft, Math.min(centerX - width / 2, maxLeft)),
        top: buttonRect.top - height - gap >= minTop
            ? buttonRect.top - height - gap
            : buttonRect.bottom + gap,
        side: 'adaptive'
    };

    box.style.left = `${Math.max(
        minLeft,
        Math.min(selected.left, maxLeft)
    )}px`;

    box.style.top = `${Math.max(
        minTop,
        Math.min(selected.top, maxTop)
    )}px`;

    box.dataset.position = selected.side;
}

export function toggleChat(forceState) {
    const { box, button, input } = getChatbotElements();

    if (!box || !button) return;

    const shouldOpen = typeof forceState === 'boolean'
        ? forceState
        : box.hidden;

    if (shouldOpen === !box.hidden) return;

    if (shouldOpen) {
        detachChatPanel();

        box.hidden = false;
        box.classList.add('is-open');

        box.setAttribute('aria-hidden', 'false');
        button.setAttribute('aria-expanded', 'true');

        requestAnimationFrame(() => {
            positionChatBox();
            input?.focus();
        });

        return;
    }

    box.classList.remove('is-open');
    box.hidden = true;

    box.setAttribute('aria-hidden', 'true');
    button.setAttribute('aria-expanded', 'false');

    button.focus();
}

export function clampRobotPosition() {
    const { robot } = getChatbotElements();

    if (!robot) return;

    const gap = CHATBOT_CONFIG.edgeGap;
    const rect = robot.getBoundingClientRect();

    const maxLeft = Math.max(
        gap,
        window.innerWidth - rect.width - gap
    );

    const maxTop = Math.max(
        gap,
        window.innerHeight - rect.height - gap
    );

    const left = Math.min(Math.max(rect.left, gap), maxLeft);
    const top = Math.min(Math.max(rect.top, gap), maxTop);

    robot.style.position = 'fixed';
    robot.style.left = `${left}px`;
    robot.style.top = `${top}px`;
    robot.style.right = 'auto';
    robot.style.bottom = 'auto';

    positionChatBox();
}

export function saveRobotPosition() {
    const { robot } = getChatbotElements();

    if (!robot) return;

    try {
        const rect = robot.getBoundingClientRect();

        localStorage.setItem(
            CHATBOT_CONFIG.storageKey,
            JSON.stringify({
                left: rect.left,
                top: rect.top
            })
        );
    } catch (error) {
        console.warn('[Chatbot] Cannot save position:', error);
    }
}

export function restoreRobotPosition() {
    const { robot } = getChatbotElements();

    if (!robot) return;

    try {
        const saved = JSON.parse(
            localStorage.getItem(CHATBOT_CONFIG.storageKey) || 'null'
        );

        if (
            !saved ||
            !Number.isFinite(saved.left) ||
            !Number.isFinite(saved.top)
        ) {
            return;
        }

        robot.style.position = 'fixed';
        robot.style.left = `${saved.left}px`;
        robot.style.top = `${saved.top}px`;
        robot.style.right = 'auto';
        robot.style.bottom = 'auto';

        clampRobotPosition();
    } catch (error) {
        console.warn('[Chatbot] Cannot restore position:', error);
    }
}

export function initializeDraggableRobot() {
    const { robot, button } = getChatbotElements();

    if (!robot || !button) return;

    button.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) {
            return;
        }

        const rect = robot.getBoundingClientRect();

        chatbotState.dragState = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startLeft: rect.left,
            startTop: rect.top,
            moved: false
        };

        robot.classList.add('is-dragging');

        button.setPointerCapture?.(event.pointerId);
    });

    button.addEventListener('pointermove', (event) => {
        if (
            !chatbotState.dragState ||
            chatbotState.dragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const deltaX = event.clientX - chatbotState.dragState.startX;
        const deltaY = event.clientY - chatbotState.dragState.startY;

        if (
            !chatbotState.dragState.moved &&
            Math.abs(deltaX) < CHATBOT_CONFIG.dragThreshold &&
            Math.abs(deltaY) < CHATBOT_CONFIG.dragThreshold
        ) {
            return;
        }

        chatbotState.dragState.moved = true;

        const rect = robot.getBoundingClientRect();
        const gap = CHATBOT_CONFIG.edgeGap;

        const left = Math.min(
            Math.max(chatbotState.dragState.startLeft + deltaX, gap),
            Math.max(gap, window.innerWidth - rect.width - gap)
        );

        const top = Math.min(
            Math.max(chatbotState.dragState.startTop + deltaY, gap),
            Math.max(gap, window.innerHeight - rect.height - gap)
        );

        robot.style.left = `${left}px`;
        robot.style.top = `${top}px`;
        robot.style.right = 'auto';
        robot.style.bottom = 'auto';

        positionChatBox();
    });

    const finishDragging = (event) => {
        if (
            !chatbotState.dragState ||
            chatbotState.dragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const moved = chatbotState.dragState.moved;

        chatbotState.dragState = null;

        robot.classList.remove('is-dragging');

        if (moved) {
            chatbotState.suppressClickUntil = Date.now() + 350;

            clampRobotPosition();
            saveRobotPosition();
        }
    };

    button.addEventListener('pointerup', finishDragging);
    button.addEventListener('pointercancel', finishDragging);

    button.addEventListener('click', (event) => {
        if (Date.now() < chatbotState.suppressClickUntil) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    restoreRobotPosition();
}

export function initializeChatbot() {
    if (chatbotState.initialized) return;

    const {
        robot,
        button,
        box,
        form,
        messages,
        closeButton
    } = getChatbotElements();

    if (!robot || !button || !box || !form || !messages) {
        return;
    }

    chatbotState.initialized = true;

    detachChatPanel();
    initializeDraggableRobot();

    form.addEventListener('submit', handleChatSubmit);

    closeButton?.addEventListener('click', () => {
        toggleChat(false);
    });

    if (!messages.querySelector('.chat-suggestion-list')) {
        appendChatSuggestions(messages);
    }

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !box.hidden) {
            toggleChat(false);
        }
    });

    window.addEventListener('resize', clampRobotPosition, {
        passive: true
    });

    window.addEventListener('resize', positionChatBox, {
        passive: true
    });

    window.visualViewport?.addEventListener('resize', positionChatBox, {
        passive: true
    });

    window.visualViewport?.addEventListener('scroll', positionChatBox, {
        passive: true
    });

    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(() => {
            positionChatBox();
        });

        observer.observe(box);
    }
}

const status = document.getElementById("status");
const form = document.getElementById("connectionForm");
const tokenInput = document.getElementById("token");
const connectButton = document.getElementById("connect");

const touchpad = document.getElementById("touchpad");
const leftClick = document.getElementById("leftClick");
const rightClick = document.getElementById("rightClick");

let socket = null;
let authenticated = false;

// Exibe o status da conexão
function showStatus(message, color) {
    status.textContent = message;
    status.style.color = color;
}

// Conexão com o servidor
form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!window.location.host) {
        showStatus(
            "Abra esta página pelo endereço do servidor.",
            "#ff5555"
        );
        return;
    }

    const protocol =
        window.location.protocol === "https:" ? "wss:" : "ws:";

    socket = new WebSocket(`${protocol}//${window.location.host}`);

    const token = tokenInput.value.trim();

    authenticated = false;
    connectButton.disabled = true;

    showStatus("Conectando...", "#ffcc66");

    socket.addEventListener("open", () => {
        socket.send(JSON.stringify({ token }));
        tokenInput.value = "";
    });

    socket.addEventListener("message", (event) => {
        const response = JSON.parse(event.data);

        if (response.status === "connected") {
            authenticated = true;
            showStatus("Conectado ao computador", "#00ff88");
        }
    });

    socket.addEventListener("error", () => {
        showStatus(
            "Erro de conexão. Verifique se o servidor está ativo.",
            "#ff5555"
        );
    });

    socket.addEventListener("close", () => {
        authenticated = false;
        connectButton.disabled = false;
        showStatus("Desconectado", "#ff5555");
    });
});

// Envia comandos ao servidor
function sendCommand(data) {
    if (
        authenticated &&
        socket &&
        socket.readyState === WebSocket.OPEN
    ) {
        socket.send(JSON.stringify(data));
    }
}

// Movimento do mouse pelo computador
let lastX = 0;
let lastY = 0;
let pointerActive = false;

// Movimento usando mouse físico
touchpad.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") return;

    pointerActive = true;

    lastX = event.clientX;
    lastY = event.clientY;

    touchpad.setPointerCapture(event.pointerId);
});

touchpad.addEventListener("pointermove", (event) => {
    if (!pointerActive || event.pointerType === "touch") return;

    const deltaX = event.clientX - lastX;
    const deltaY = event.clientY - lastY;

    lastX = event.clientX;
    lastY = event.clientY;

    sendCommand({
        action: "move",
        x: Math.round(deltaX * 1.5),
        y: Math.round(deltaY * 1.5)
    });
});

touchpad.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch") {
        pointerActive = false;
    }
});

touchpad.addEventListener("pointercancel", () => {
    pointerActive = false;
});

// Gestos usando os dedos
let lastTouchX = 0;
let lastTouchY = 0;
let lastScrollY = 0;
let scrollAccumulator = 0;

// Início do toque
touchpad.addEventListener("touchstart", (event) => {
    event.preventDefault();

    if (event.touches.length === 1) {
        lastTouchX = event.touches[0].clientX;
        lastTouchY = event.touches[0].clientY;
    }

    if (event.touches.length === 2) {
        lastScrollY =
            (event.touches[0].clientY +
             event.touches[1].clientY) / 2;

        scrollAccumulator = 0;
    }
}, { passive: false });

// Movimento dos dedos
touchpad.addEventListener("touchmove", (event) => {
    event.preventDefault();

    // Um dedo: movimenta o cursor
    if (event.touches.length === 1) {
        const touch = event.touches[0];

        const deltaX = touch.clientX - lastTouchX;
        const deltaY = touch.clientY - lastTouchY;

        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;

        sendCommand({
            action: "move",
            x: Math.round(deltaX * 1.5),
            y: Math.round(deltaY * 1.5)
        });
    }

    // Dois dedos: rola a tela
    if (event.touches.length === 2) {
        const currentY =
            (event.touches[0].clientY +
             event.touches[1].clientY) / 2;

        const deltaY = currentY - lastScrollY;

        lastScrollY = currentY;
        scrollAccumulator -= deltaY;

        const amount = Math.trunc(scrollAccumulator / 25);

        if (amount !== 0) {
            sendCommand({
                action: "scroll",
                amount: amount
            });

            scrollAccumulator -= amount * 25;
        }
    }
}, { passive: false });

// Finalização do toque
touchpad.addEventListener("touchend", (event) => {
    if (event.touches.length === 1) {
        lastTouchX = event.touches[0].clientX;
        lastTouchY = event.touches[0].clientY;
    }
});

// Clique esquerdo
leftClick.addEventListener("click", () => {
    sendCommand({
        action: "click"
    });
});

// Clique direito
rightClick.addEventListener("click", () => {
    sendCommand({
        action: "right_click"
    });
});


const status = document.getElementById("status");
const form = document.getElementById("connectionForm");
const tokenInput = document.getElementById("token");
const connectButton = document.getElementById("connect");

const touchpad = document.getElementById("touchpad");
const leftClick = document.getElementById("leftClick");
const rightClick = document.getElementById("rightClick");

// Endereço público do servidor no Render
const SERVER_URL = "wss://SEU-SERVICO.onrender.com";

let socket = null;
let authenticated = false;
let pcConnected = false;

function showStatus(message, color) {
    status.textContent = message;
    status.style.color = color;
}

// Conexão com o servidor
form.addEventListener("submit", (event) => {
    event.preventDefault();

    const token = tokenInput.value.trim();

    if (!token) {
        showStatus("Informe o token de acesso.", "#ff5555");
        return;
    }

    if (socket) {
        socket.close();
    }

    authenticated = false;
    pcConnected = false;
    connectButton.disabled = true;

    showStatus("Conectando ao servidor...", "#ffcc66");

    const currentSocket = new WebSocket(SERVER_URL);
    socket = currentSocket;

    currentSocket.addEventListener("open", () => {
        currentSocket.send(JSON.stringify({
            role: "control",
            token: token
        }));

        tokenInput.value = "";
    });

    currentSocket.addEventListener("message", (event) => {
        let response;

        try {
            response = JSON.parse(event.data);
        } catch {
            showStatus("Resposta inválida do servidor.", "#ff5555");
            return;
        }

        if (response.status === "connected") {
            authenticated = true;

            showStatus(
                "Celular autenticado! Aguardando computador...",
                "#ffcc66"
            );
        }

        else if (response.status === "pc_connected") {
            pcConnected = true;

            showStatus(
                "Computador conectado! Controle disponível.",
                "#00ff88"
            );
        }

        else if (response.status === "pc_disconnected") {
            pcConnected = false;

            showStatus("Computador desconectado.", "#ff5555");
        }

        else if (response.status === "error") {
            authenticated = false;
            pcConnected = false;

            showStatus(
                response.message || "Falha na autenticação.",
                "#ff5555"
            );
        }
    });

    currentSocket.addEventListener("error", () => {
        if (socket !== currentSocket) return;

        showStatus(
            "Erro de conexão. Verifique o servidor do Render.",
            "#ff5555"
        );
    });

    currentSocket.addEventListener("close", () => {
        if (socket !== currentSocket) return;

        authenticated = false;
        pcConnected = false;
        connectButton.disabled = false;

        showStatus("Conexão encerrada.", "#ff5555");
    });
});

// Envia comandos ao computador
function sendCommand(data) {
    if (
        authenticated &&
        pcConnected &&
        socket &&
        socket.readyState === WebSocket.OPEN
    ) {
        socket.send(JSON.stringify(data));
    }
}

// Movimento do mouse
let lastX = 0;
let lastY = 0;
let pointerActive = false;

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

// Gestos pelo celular
let lastTouchX = 0;
let lastTouchY = 0;
let lastScrollY = 0;
let scrollAccumulator = 0;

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

touchpad.addEventListener("touchmove", (event) => {
    event.preventDefault();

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

touchpad.addEventListener("touchend", (event) => {
    if (event.touches.length === 1) {
        lastTouchX = event.touches[0].clientX;
        lastTouchY = event.touches[0].clientY;
    }
});

// Rolagem pela rodinha
touchpad.addEventListener("wheel", (event) => {
    event.preventDefault();

    const amount = Math.round(-event.deltaY / 50);

    if (amount !== 0) {
        sendCommand({
            action: "scroll",
            amount: amount
        });
    }
}, { passive: false });

// Clique esquerdo
leftClick.addEventListener("click", () => {
    sendCommand({ action: "click" });
});

// Clique direito
rightClick.addEventListener("click", () => {
    sendCommand({ action: "right_click" });
});

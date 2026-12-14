
const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

const PC_TOKEN = process.env.PC_TOKEN;
const CONTROL_TOKEN = process.env.CONTROL_TOKEN;

if (!PC_TOKEN || !CONTROL_TOKEN) {
    console.error("ERRO: Configure PC_TOKEN e CONTROL_TOKEN.");
    process.exit(1);
}

let pcClient = null;
let controlClient = null;

function sendStatus(socket, status, message) {
    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ status, message }));
    }
}

app.get("/", (req, res) => {
    res.json({
        server: "Controle Portátil",
        status: "online"
    });
});

wss.on("connection", (socket) => {
    let authenticated = false;
    let clientType = null;

    console.log("Nova conexão recebida.");

    socket.on("message", (message) => {
        try {
            const data = JSON.parse(message.toString());

            if (!authenticated) {

                if (data.role === "pc" && data.token === PC_TOKEN) {
                    if (pcClient && pcClient !== socket) {
                        pcClient.close();
                    }

                    pcClient = socket;
                    clientType = "pc";
                    authenticated = true;

                    console.log("Computador autenticado.");

                    sendStatus(socket, "connected", "Computador autenticado.");

                    sendStatus(
                        controlClient,
                        "pc_connected",
                        "Computador disponível."
                    );

                    return;
                }

                if (data.role === "control" && data.token === CONTROL_TOKEN) {
                    if (controlClient && controlClient !== socket) {
                        controlClient.close();
                    }

                    controlClient = socket;
                    clientType = "control";
                    authenticated = true;

                    console.log("Celular autenticado.");

                    sendStatus(socket, "connected", "Celular autenticado.");

                    sendStatus(
                        socket,
                        pcClient && pcClient.readyState === WebSocket.OPEN
                            ? "pc_connected"
                            : "pc_disconnected",
                        "Estado do computador."
                    );

                    return;
                }

                console.warn("Autenticação recusada.");
                socket.close();
                return;
            }

            if (clientType === "control") {
                const allowedActions = [
                    "move",
                    "click",
                    "right_click",
                    "scroll",
                    "key"
                ];

                if (!allowedActions.includes(data.action)) {
                    return;
                }

                if (pcClient && pcClient.readyState === WebSocket.OPEN) {
                    pcClient.send(JSON.stringify(data));
                } else {
                    sendStatus(
                        socket,
                        "pc_disconnected",
                        "O computador não está conectado."
                    );
                }
            }

        } catch (error) {
            console.error("Erro ao processar mensagem:", error.message);
        }
    });

    socket.on("close", () => {
        if (clientType === "pc" && pcClient === socket) {
            pcClient = null;

            console.log("Computador desconectado.");

            sendStatus(
                controlClient,
                "pc_disconnected",
                "Computador desconectado."
            );
        }

        if (clientType === "control" && controlClient === socket) {
            controlClient = null;
            console.log("Celular desconectado.");
        }
    });

    socket.on("error", (error) => {
        console.error("Erro WebSocket:", error.message);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("Servidor Controle Portátil iniciado.");
    console.log("Porta:", PORT);
});

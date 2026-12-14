
import json
import os
import time

import pyautogui
import websocket

pyautogui.FAILSAFE = True

# Endereço público do servidor no Render
SERVER_URL = "wss://controle-portatio-3.onrender.com"
# Token de autenticação do computador
PC_TOKEN = os.getenv("PC_TOKEN")


def execute(command):
    action = command.get("action")

    if action == "move":
        x = command.get("x", 0)
        y = command.get("y", 0)

        if isinstance(x, (int, float)) and isinstance(y, (int, float)):
            x = max(-100, min(100, x))
            y = max(-100, min(100, y))

            pyautogui.moveRel(x, y)

    elif action == "click":
        pyautogui.click()

    elif action == "right_click":
        pyautogui.rightClick()

    elif action == "scroll":
        amount = command.get("amount", 0)

        if isinstance(amount, (int, float)):
            amount = max(-10, min(10, amount))
            pyautogui.scroll(amount)

    elif action == "key":
        allowed = {
            "enter", "backspace", "space",
            "tab", "esc", "up", "down",
            "left", "right"
        }

        key = command.get("key")

        if key in allowed:
            pyautogui.press(key)


def on_open(ws):
    print("Conectado ao servidor. Enviando autenticação...")

    ws.send(json.dumps({
        "role": "pc",
        "token": PC_TOKEN
    }))


def on_message(ws, message):
    try:
        data = json.loads(message)

        if data.get("status") == "connected":
            print("Computador autenticado no servidor!")
            return

        if data.get("status") == "pc_connected":
            return

        if "action" in data:
            execute(data)

    except Exception as error:
        print("Erro ao executar comando:", error)


def on_error(ws, error):
    print("Erro na conexão:", error)


def on_close(ws, close_status_code, close_message):
    print("Conexão encerrada.")


def main():
    if not PC_TOKEN:
        print("ERRO: configure a variável PC_TOKEN.")
        return

    while True:
        try:
            print("Tentando conectar ao servidor...")

            ws = websocket.WebSocketApp(
                SERVER_URL,
                on_open=on_open,
                on_message=on_message,
                on_error=on_error,
                on_close=on_close
            )

            ws.run_forever(
                ping_interval=30,
                ping_timeout=10
            )

        except Exception as error:
            print("Falha:", error)

        print("Nova tentativa em 5 segundos...")
        time.sleep(5)


if __name__ == "__main__":
    main()


import sys
import json
import pyautogui

pyautogui.FAILSAFE = True

def execute(command):
    action = command.get("action")

    # Movimento do mouse
    if action == "move":
        x = max(-100, min(100, command.get("x", 0)))
        y = max(-100, min(100, command.get("y", 0)))

        pyautogui.moveRel(x, y)

    # Clique esquerdo
    elif action == "click":
        pyautogui.click()

    # Clique direito
    elif action == "right_click":
        pyautogui.rightClick()

    # Rolagem da tela
    elif action == "scroll":
        amount = max(-10, min(10, command.get("amount", 0)))
        pyautogui.scroll(amount)

    # Teclado
    elif action == "key":
        allowed = {
            "enter", "backspace", "space",
            "tab", "esc", "up", "down",
            "left", "right"
        }

        key = command.get("key")

        if key in allowed:
            pyautogui.press(key)


# Recebe comandos enviados pelo Node.js
for line in sys.stdin:
    try:
        command = json.loads(line)
        execute(command)

    except Exception as error:
        print(str(error), file=sys.stderr, flush=True)

from pathlib import Path
from urllib.request import urlopen
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "en-US": "https://learn.microsoft.com/en-us/msdn-files/resources/msdn/goglobal/keyboards/kbdus.html",
    "ps-AF": "https://learn.microsoft.com/en-us/globalization/keyboards/kbdpash.html",
    "fa-AF": "https://learn.microsoft.com/en-us/globalization/keyboards/kbdfar.html",
}
ROWS = [
    "Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace",
    "Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash",
    "CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter",
    "ShiftLeft IntlBackslash KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight",
]
STATES = ["normalstate", "shiftstate", "altgrstate", "shiftaltgrstate"]
MODERN_STATES = ["normallower", "shiftlower", "ctrlaltlower", "shiftctrlaltlower"]
MODIFIERS = {"Backspace", "Tab", "CapsLock", "Enter", "ShiftLeft", "ShiftRight"}

def parse(html, language):
    result = [{} for _ in ROWS]
    states = MODERN_STATES if "ID=normallower" in html else STATES
    for index, state in enumerate(states):
        layer = re.search(r"<DIV ID=['\"]?" + state + r"['\"]?\s.*?</DIV>", html, re.I | re.S)
        if not layer:
            continue
        tables = re.findall(r"<TABLE\b.*?</TABLE>", layer[0], re.I | re.S)
        for line, keys in enumerate(ROWS):
            cells = re.findall(r"<TD\b.*?</TD>", tables[line], re.I | re.S)
            if language == "fa-AF" and line == 1:
                keys = keys.replace("Backslash", "Enter")
            if language == "fa-AF" and line == 2:
                keys = keys.replace("Enter", "Backslash Enter")
            assert len(cells) == len(keys.split()), (language, state, line, len(cells))
            for key, cell in zip(keys.split(), cells):
                if key in MODIFIERS:
                    continue
                values = result[line].setdefault(key, [""] * 4)
                code = re.search(r"alt=['\"]U\+([0-9a-f]{4,6})", cell, re.I)
                if code:
                    values[index] = chr(int(code[1], 16))
    return result

def read_source(language, source):
    name = source.rsplit("/", 1)[-1].replace(".html", "")
    suffix = ".html" if language == "en-US" else "-modern.html"
    cached = ROOT / ".tori-cache" / (name + suffix)
    if cached.exists():
        return cached.read_text(encoding="utf-8")
    with urlopen(source, timeout=20) as response:
        return response.read().decode()

if __name__ == "__main__":
    data = {language: parse(read_source(language, source), language) for language, source in SOURCES.items()}
    # The legacy US diagram repeats the slash keycap image for Shift.
    data["en-US"][3]["Slash"][1] = "?"
    (ROOT / "src/shared/layouts.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

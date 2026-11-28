from __future__ import annotations

import asyncio
import ctypes
import subprocess
import sys
from typing import Any, Dict, List, Optional, Tuple

from ..models.run import VerificationState
from ..models.workflow import ActionType, Postcondition, Step, TargetCandidate
from .base import BaseDriver, DriverHealth

try:
    import win32api
    import win32con
    import win32gui
    HAS_WIN32 = sys.platform == "win32"
except ImportError:
    HAS_WIN32 = False


# Safe, explicitly allowlisted built-in Windows utilities that can be launched by name
SAFE_DESKTOP_APPS = {
    "notepad": "notepad.exe",
    "notepad.exe": "notepad.exe",
    "calc": "calc.exe",
    "calc.exe": "calc.exe",
    "calculator": "calc.exe",
    "mspaint": "mspaint.exe",
    "paint": "mspaint.exe",
}


def _send_unicode_text(text: str) -> None:
    """Sends Unicode text to the focused Windows window via SendInput."""
    KEYEVENTF_UNICODE = 0x0004
    KEYEVENTF_KEYUP = 0x0002
    INPUT_KEYBOARD = 1

    class KEYBDINPUT(ctypes.Structure):
        _fields_ = [
            ("wVk", ctypes.c_ushort),
            ("wScan", ctypes.c_ushort),
            ("dwFlags", ctypes.c_ulong),
            ("time", ctypes.c_ulong),
            ("dwExtraInfo", ctypes.POINTER(ctypes.c_ulong)),
        ]

    class INPUT(ctypes.Structure):
        _fields_ = [
            ("type", ctypes.c_ulong),
            ("ki", KEYBDINPUT),
            ("padding", ctypes.c_ubyte * 8),
        ]

    for ch in text:
        code = ord(ch)
        down = INPUT(type=INPUT_KEYBOARD, ki=KEYBDINPUT(0, code, KEYEVENTF_UNICODE, 0, None))
        up = INPUT(type=INPUT_KEYBOARD, ki=KEYBDINPUT(0, code, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP, 0, None))
        ctypes.windll.user32.SendInput(1, ctypes.byref(down), ctypes.sizeof(INPUT))
        ctypes.windll.user32.SendInput(1, ctypes.byref(up), ctypes.sizeof(INPUT))


class DesktopDriver(BaseDriver):
    """
    Windows Desktop Automation Driver (Stage 9).
    Supports Windows top-level window targeting, focus management, Unicode text input,
    key presses, safe allowlisted app launch, and foreground window verification.
    """

    def __init__(self):
        super().__init__(surface="desktop")

    async def health(self) -> DriverHealth:
        if not HAS_WIN32:
            return DriverHealth(
                status="unavailable",
                surface="desktop",
                reason="Desktop automation requires Windows (win32gui/win32api).",
                details={"platform": sys.platform, "enabled": False},
            )
        return DriverHealth(
            status="available",
            surface="desktop",
            details={
                "platform": "windows",
                "enabled": True,
                "supported_actions": ["navigate", "click", "type", "keypress", "wait_for", "assert"],
                "limitations": "Supports Windows native top-level windows via Win32. Custom OpenGL/DirectX canvases are not supported.",
            },
        )

    def _find_window_by_hint(self, hint: str) -> Optional[Tuple[int, str]]:
        if not HAS_WIN32 or not hint:
            return None
        needle = hint.strip().lower()
        matches: List[Tuple[int, str]] = []

        def _enum_cb(hwnd, _):
            if not win32gui.IsWindowVisible(hwnd):
                return
            title = (win32gui.GetWindowText(hwnd) or "").strip()
            if title and needle in title.lower():
                matches.append((hwnd, title))

        win32gui.EnumWindows(_enum_cb, None)
        return matches[0] if matches else None

    def _focus_window(self, hwnd: int) -> None:
        if not HAS_WIN32:
            return
        try:
            if win32gui.IsIconic(hwnd):
                win32gui.ShowWindow(hwnd, win32con.SW_RESTORE)
            win32gui.SetForegroundWindow(hwnd)
        except Exception:
            pass

    async def find_target(
        self,
        step: Step,
        candidates: Optional[List[TargetCandidate]] = None,
    ) -> Tuple[Optional[Any], Optional[str], Optional[TargetCandidate]]:
        if not HAS_WIN32:
            return None, "Desktop automation requires Windows.", None

        hint = ""
        if step.target:
            hint = step.target.active_window or step.target.name or step.target.text or ""
        if not hint:
            hint = str(step.args.get("window_title") or step.args.get("app") or "")

        if hint:
            found = self._find_window_by_hint(hint)
            if found:
                hwnd, title = found
                return {"hwnd": hwnd, "title": title}, None, TargetCandidate(strategy="window_title", value=title, confidence=0.9)
            return None, f"Desktop window matching '{hint}' was not found.", None

        hwnd = win32gui.GetForegroundWindow()
        if hwnd:
            title = win32gui.GetWindowText(hwnd) or "Active Window"
            return {"hwnd": hwnd, "title": title}, None, TargetCandidate(strategy="foreground_window", value=title, confidence=0.8)
        return None, "No active desktop window found.", None

    def _substitute_params(self, text: str, params: Dict[str, Any]) -> str:
        result = text
        for k, v in params.items():
            result = result.replace(f"{{{{{k}}}}}", str(v))
        return result

    async def act(
        self,
        step: Step,
        parameters: Dict[str, Any],
    ) -> Tuple[bool, Optional[str], Dict[str, Any]]:
        if not HAS_WIN32:
            return False, "Desktop automation is only supported on Windows.", {"surface": "desktop"}

        observed: Dict[str, Any] = {"surface": "desktop"}
        try:
            if step.action == ActionType.NAVIGATE:
                app_or_win = self._substitute_params(str(step.args.get("app") or step.args.get("url") or step.args.get("window_title") or ""), parameters)
                clean = app_or_win.replace("desktop://", "").strip()
                found = self._find_window_by_hint(clean)
                if found:
                    hwnd, title = found
                    self._focus_window(hwnd)
                    observed["active_window"] = title
                    return True, None, observed
                exe = SAFE_DESKTOP_APPS.get(clean.lower())
                if exe:
                    subprocess.Popen([exe])
                    await asyncio.sleep(0.8)
                    observed["launched_app"] = exe
                    return True, None, observed
                return False, f"Desktop app or window '{clean}' is not running and is not in the safe launch allowlist.", observed

            elif step.action == ActionType.TYPE:
                target_info, err, _ = await self.find_target(step)
                if target_info and target_info.get("hwnd"):
                    self._focus_window(target_info["hwnd"])
                    await asyncio.sleep(0.1)
                raw_val = self._substitute_params(str(step.args.get("value") or ""), parameters)
                _send_unicode_text(raw_val)
                observed["typed_length"] = len(raw_val)
                return True, None, observed

            elif step.action == ActionType.CLICK:
                target_info, err, _ = await self.find_target(step)
                if err or not target_info:
                    return False, err or "Target desktop window not found", observed
                hwnd = target_info["hwnd"]
                self._focus_window(hwnd)
                await asyncio.sleep(0.1)
                bbox = step.target.bounding_box if step.target else None
                if bbox and "x" in bbox and "y" in bbox:
                    cx = int(bbox["x"] + bbox.get("width", 0) / 2)
                    cy = int(bbox["y"] + bbox.get("height", 0) / 2)
                else:
                    left, top, right, bottom = win32gui.GetWindowRect(hwnd)
                    cx = int((left + right) / 2)
                    cy = int((top + bottom) / 2)
                win32api.SetCursorPos((cx, cy))
                win32api.mouse_event(win32con.MOUSEEVENTF_LEFTDOWN, cx, cy, 0, 0)
                win32api.mouse_event(win32con.MOUSEEVENTF_LEFTUP, cx, cy, 0, 0)
                observed["clicked"] = {"x": cx, "y": cy, "window": target_info["title"]}
                return True, None, observed

            elif step.action == ActionType.KEYPRESS:
                key = str(step.args.get("key") or "Enter").lower()
                vk_map = {"enter": win32con.VK_RETURN, "tab": win32con.VK_TAB, "escape": win32con.VK_ESCAPE}
                vk = vk_map.get(key, win32con.VK_RETURN)
                win32api.keybd_event(vk, 0, 0, 0)
                win32api.keybd_event(vk, 0, win32con.KEYEVENTF_KEYUP, 0)
                observed["keypress"] = key
                return True, None, observed

            elif step.action == ActionType.WAIT_FOR:
                ms = max(0, min(int(step.args.get("ms", 1000)), 30000))
                await asyncio.sleep(ms / 1000.0)
                return True, None, observed

            elif step.action == ActionType.ASSERT:
                obs = await self.observe()
                expected = self._substitute_params(str(step.args.get("text") or step.args.get("window_title") or ""), parameters)
                if expected and expected.lower() not in (obs.get("active_window") or "").lower():
                    return False, f"Active window '{obs.get('active_window')}' did not match '{expected}'", obs
                return True, None, obs

            return False, f"Unsupported desktop action: {step.action.value}", observed
        except Exception as exc:
            return False, str(exc), observed

    async def observe(self, query: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        if not HAS_WIN32:
            return {"surface": "desktop", "active_window": "", "status": "unavailable"}
        hwnd = win32gui.GetForegroundWindow()
        title = win32gui.GetWindowText(hwnd) if hwnd else ""
        return {"surface": "desktop", "active_window": title, "status": "available"}

    async def verify(
        self,
        conditions: List[Postcondition],
        parameters: Dict[str, Any],
    ) -> Tuple[VerificationState, Dict[str, Any]]:
        obs = await self.observe()
        if not conditions:
            return VerificationState.VERIFIED_SUCCESS, obs
        active_title = (obs.get("active_window") or "").lower()
        for cond in conditions:
            expected = self._substitute_params(str(cond.value or ""), parameters).lower()
            if cond.type in ("url_matches", "window_title_contains") and expected and expected not in active_title:
                return VerificationState.FAILED, {**obs, "failed_condition": cond.type, "expected": expected}
        return VerificationState.VERIFIED_SUCCESS, obs

    async def capture_state(self) -> Dict[str, Any]:
        return await self.observe()

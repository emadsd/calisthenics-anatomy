"""Runs the real app on an Android emulator with a make-believe sensor (sensor.py) and a stand-in for the watch's own
app (watch/), and checks what a trainee with a watch would see and feel.

  python run.py app.apk watch.apk [part…]    (one emulator running, its Bluetooth on; pip install uiautomator2 bumble)

Without names of parts it runs all of them.
"""

import json
import pathlib
import re
import subprocess
import sys
import time

import uiautomator2 as u2

HERE = pathlib.Path(__file__).parent
OUT = HERE / "out"
OUT.mkdir(exist_ok=True)
APP = "com.calisthenicsanatomy.app"
APK, WATCH_APK = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3:]

problems = []
started = time.time()


def say(text):
    print(f"[{time.time() - started:6.1f}] {text}", flush=True)


def check(ok, what):
    say(f"{'✔' if ok else '✖'} {what}")
    if not ok:
        problems.append(what)
        shot(f"failed-{len(problems)}")
    return bool(ok)


def adb(*args, timeout=60):
    r = subprocess.run(["adb", *args], capture_output=True, text=True, errors="replace", timeout=timeout)  # the log can hold stray bytes
    return (r.stdout + r.stderr).strip()


def shell(command, timeout=60):
    return adb("shell", command, timeout=timeout)


def until(what, timeout=20, every=0.4):
    """Waits for something to be true; returns it, or the last (false) answer."""
    end = time.time() + timeout
    while True:
        try:
            got = what()
        except Exception as e:  # the screen changed while it was being read
            got = None
            last = e
        if got or time.time() > end:
            return got
        time.sleep(every)


shots = 0


def shot(name):
    global shots
    shots += 1
    try:
        d.screenshot(str(OUT / f"{shots:02d}-{name}.png"))
    except Exception as e:
        say(f"  (no screenshot: {e})")


# ── The sensors ───────────────────────────────────────────────────────────
class Sensor:
    def __init__(self, name, address, key):
        self.control = OUT / f"{key}.json"
        self.state = {"on": False, "bpm": 92, "contact": True}
        self.set()
        self.log = OUT / f"sensor-{key}.log"
        self.process = subprocess.Popen([sys.executable, str(HERE / "sensor.py"), name, address, str(self.control)], stdout=open(self.log, "w"), stderr=subprocess.STDOUT)

    def set(self, **changes):
        self.state.update(changes)
        self.control.write_text(json.dumps(self.state))

    def said(self, text):
        return text in self.log.read_text()

    def last(self, *texts):
        """Which of these its log said last."""
        log = self.log.read_text()
        return max(texts, key=log.rfind) if any(t in log for t in texts) else None


# ── The watch's own app ───────────────────────────────────────────────────
def heard(since=0):
    """What reached the watch: [(kind, title, text, buttons, rest)], oldest first."""
    lines = re.findall(r"WATCH\s*:\s(.*)", adb("logcat", "-d", "-s", "WATCH:I"))
    out = []
    for line in lines:
        parts = line.split("|")
        if parts[0] in ("posted", "removed", "pressed", "failed", "no button"):
            out.append((parts[0], parts[1] if len(parts) > 1 else "", parts[2] if len(parts) > 2 else "", parts[3] if len(parts) > 3 else "", "|".join(parts[4:])))
    return out[since:]


def posted(since=0):
    return [h for h in heard(since) if h[0] == "posted"]


def press(button):
    shell(f"am broadcast -n test.watch/.Press -a test.watch.PRESS --es button '{button}'")


def on_watch():
    """The one notification that is up now, or None."""
    up = []
    for kind, title, *more in heard():
        if kind == "posted":
            up.append((title, *more))
        elif kind == "removed":
            for i, n in enumerate(up):
                if n[0] == title:
                    up.pop(i)
                    break
    return up


# ── The phone ─────────────────────────────────────────────────────────────
def crashed():
    return re.findall(r"(FATAL EXCEPTION.*|.*Fatal signal.*|.*ANR in com\.calis.*)", adb("logcat", "-d", timeout=120))


cleared = 0


def unblock():
    """On a slow machine the emulator's own home screen may hang: Android's "isn't responding" covers the app until it
    is answered. (If it's our app, crashed() finds it in the log.)"""
    global cleared
    if time.time() - cleared < 3:
        return
    cleared = time.time()
    hung = d(textContains="responding")
    if hung.exists and d(text="Close app").exists:
        say(f"  ({hung.info['text']}: closed)")
        d(text="Wait" if "Calisthenics" in hung.info["text"] else "Close app").click()
        time.sleep(1)


def named(text, exactly=False):
    """Something on screen by its text or its accessibility label (either may start with it; headings may be in capitals)."""
    for by in ({"text": text}, {"description": text}, {"descriptionStartsWith": text}, {"textStartsWith": text}, {"text": text.upper()})[: 2 if exactly else None]:
        el = d(**by)
        if el.exists:
            return el
    unblock()
    return None


def sees(text, timeout=15):
    return until(lambda: named(text), timeout)


def tap(text, timeout=20):
    el = sees(text, timeout)
    if not el:
        shot("missing")
        raise SystemExit(f"nothing on screen is called “{text}”")
    el.click()
    time.sleep(0.6)


def scroll_to(text, swipes=12, exactly=False):
    for _ in range(swipes):
        el = named(text, exactly)
        if el:
            top, bottom = el.info["bounds"]["top"], el.info["bounds"]["bottom"]
            if top > 150 and bottom < d.info["displayHeight"] - 260:
                return el
        w, h = d.window_size()
        d.swipe(w // 2, int(h * 0.7), w // 2, int(h * 0.4), 0.25)
        time.sleep(0.5)
    return named(text, exactly)


def to_top():
    """The page from its beginning (Train stays where it was left)."""
    w, h = d.window_size()
    for _ in range(3):
        d.swipe(w // 2, int(h * 0.35), w // 2, int(h * 0.8), 0.15)
        time.sleep(0.4)


def question(button, timeout=10):
    """A button of one of the app's own questions (Android may show it in capitals), once it is asked."""
    return until(lambda: next((b for b in [d(className="android.widget.Button", textMatches=f"(?i)^{button}$")] if b.exists), None), timeout)


def answer(button):
    el = question(button)
    if not el:
        shot("missing")
        raise SystemExit(f"the question has no button “{button}”")
    el.click()
    time.sleep(0.6)


def allow():
    """Android's permission question."""
    button = until(lambda: next((b for b in (d(resourceId="com.android.permissioncontroller:id/permission_allow_button"), d(resourceId="com.android.permissioncontroller:id/permission_allow_foreground_only_button")) if b.exists), None), 15)
    if not button:
        return False
    shot("question")
    button.click()
    time.sleep(1)
    return True


def open_app():
    shell(f"monkey -p {APP} -c android.intent.category.LAUNCHER 1")


def bpm_on_screen():
    for el in (d(descriptionMatches=r"^Heart rate \d+$"), d(descriptionMatches=r"^\d+ beats per minute$")):
        if el.exists:
            return int(re.search(r"\d+", el.info["contentDescription"]).group())
    return None


say(f"Android {shell('getprop ro.build.version.release')} (API {shell('getprop ro.build.version.sdk')})")
adb("logcat", "-G", "16M")
adb("logcat", "-c")
say(adb("install", "-r", "-t", WATCH_APK, timeout=180))
say(adb("install", "-r", APK, timeout=300))
shell("cmd notification allow_listener test.watch/test.watch.Listener")
shell("settings put system screen_off_timeout 1800000")
# On a slow machine the emulator's own home screen may hang: its "isn't responding" would cover the app. (Ours is looked for in the log.)
shell("settings put global hide_error_dialogs 1")
d = u2.connect()
d.settings["wait_timeout"] = 5
d.jsonrpc.setConfigurator({"waitForIdleTimeout": 0, "waitForSelectorTimeout": 0})
until(lambda: "listening" in adb("logcat", "-d", "-s", "WATCH:I"), 20)
say(f"watch app: {adb('logcat', '-d', '-s', 'WATCH:I').splitlines()[-1]}")
fenix = Sensor("fenix 8 Pro", "C0:FF:EE:00:00:01", "fenix")
strap = Sensor("HRM 600", "C0:FF:EE:00:00:02", "strap")


def start():
    """The start."""
    shell("input keyevent KEYCODE_HOME")
    time.sleep(3)
    unblock()
    time.sleep(1)
    shot("home")  # the phone itself, before the app: whether its own clock is whole
    say(f"  status bar: {re.findall(r'(?:mFrame|frame)=.*', shell('dumpsys window StatusBar'))[:2]}")
    open_app()
    check(sees("Flexibility", 90), "the app starts")
    time.sleep(3)
    shot("start")
    check(not crashed(), "without a crash")
    asked = shell(f"dumpsys package {APP}")
    check("android.permission.BLUETOOTH_SCAN" in asked and "android.permission.BLUETOOTH_CONNECT" in asked and "android.permission.POST_NOTIFICATIONS" in asked, "it declares the permissions it needs")
    check("android.permission.ACCESS_FINE_LOCATION" not in asked, "and none for location on this Android")


def buzz():
    """The buzz."""
    tap("Train")
    tap("Watch and heart rate")
    check(sees("Buzz on your watch"), "the panel opens")
    shot("panel")
    check(sees("Find my watch or strap", 5), "the Bluetooth module is there")
    d(className="android.widget.Switch").click() if d(className="android.widget.Switch").exists else tap("Buzz on your watch")
    check(allow(), "Android asks for notifications")
    check(sees("Send a test", 15), "allowed: the buzz is on")
    channel = shell(f"dumpsys notification | grep -A3 session_cues | head -8")
    say(f"  channel: {channel[:400]}")
    tap("Send a test")
    got = until(lambda: posted(), 15)
    check(got and got[-1][1] == "It works" and got[-1][3] == "Done", f"the watch gets the test: {got[-1] if got else None}")
    check(got and "importance=3" in got[-1][4] and "ongoing=false" in got[-1][4], "as a normal notification: not silent, not ongoing")
    shot("test-sent")
    press("Done")
    check(sees("The Done button got through", 15), "its Done button reaches the app")
    check(until(lambda: ("removed", "It works") in [h[:2] for h in heard()], 10), "and the notification goes away")
    shot("test-pressed")


def sensor():
    """The sensor."""
    strap.set(on=True, bpm=61)
    fenix.set(on=True, bpm=92)
    until(lambda: fenix.said("announcing") and strap.said("announcing"), 40)
    say(f"  sensors: {fenix.log.read_text()[-200:].strip()!r}")
    tap("Find my watch or strap")
    check(allow(), "Android asks for nearby devices")
    found = sees("Use fenix 8 Pro", 60)
    shot("found")
    check(found, "the watch is found by its name")
    check(sees("Use HRM 600", 15), "and so is the other sensor")
    if found:
        tap("Use fenix 8 Pro")
        check(until(lambda: bpm_on_screen() == 92, 40), f"connected: its heart rate is on screen ({bpm_on_screen()})")
        shot("connected")
        fenix.set(bpm=131)
        check(until(lambda: bpm_on_screen() == 131, 10), "and follows it")
        fenix.set(contact=False)
        check(until(lambda: bpm_on_screen() is None, 10), "taken off the wrist: no number")
        fenix.set(contact=True, bpm=95)
        check(until(lambda: bpm_on_screen() == 95, 10), "back on: the number is back")
        fenix.set(on=False)
        check(sees("Looking for fenix 8 Pro", 20), "the broadcast ends: the app looks for it")
        time.sleep(3)
        fenix.set(on=True, bpm=97)
        check(until(lambda: bpm_on_screen() == 97, 60), "it’s back: connected again without a tap")
        shell("cmd bluetooth_manager disable")
        check(sees("Bluetooth is off.", 30), "Bluetooth switched off: it says so")
        shot("bluetooth-off")
        shell("cmd bluetooth_manager enable")
        check(until(lambda: bpm_on_screen() == 97, 90), "switched on: connected again")
        check(strap.log.read_text().count("connected:") == 0, "the other sensor was never touched")
        chip = scroll_to("Rest until under 120")
        check(chip, "rests can wait for the heart rate")
        if chip:
            chip.click()
        shot("panel-connected")
    d.press("back")
    time.sleep(1)
    check(sees("Flexibility: ", 10), "Back closes the panel")


def own_link():
    """A watch that is connected to the phone for its own app, and doesn't announce its heart rate."""
    tap("Watch and heart rate")
    strap.set(on=False)
    until(lambda: bpm_on_screen(), 30)
    tap("Forget it")
    check(sees("Find my watch or strap", 10), "forgotten")
    until(lambda: fenix.last("announcing", "connected:") == "announcing", 15)
    shell("pm grant test.watch android.permission.BLUETOOTH_CONNECT")
    link = lambda: re.findall(r"link\|(\w+)", adb("logcat", "-d", "-s", "WATCH:I"))
    shell("am broadcast -n test.watch/.Link -a test.watch.LINK --es address C0:FF:EE:00:00:01")
    check(until(lambda: link()[-1:] == ["connected"], 30), "the watch's own app is connected to it")
    tap("Find my watch or strap")
    offered = sees("Nothing is broadcasting a heart rate yet", 30)
    shot("offered")
    check(offered, "nothing announces itself: what the phone is connected to is offered")
    row = next((n for n in ("Use fenix 8 Pro", "Use Sensor 00:01") if named(n)), None)
    check(row, f"the watch among it ({row})")
    tap(row)
    check(until(lambda: bpm_on_screen() == 97, 30), "and its heart rate comes over that connection")
    d.press("back")
    check(until(lambda: fenix.last("updates on", "updates off") == "updates off", 15), "off the screen: the watch is told to stop sending")
    check(fenix.last("disconnected", "connected:") == "connected:", "and stays connected to its own app")
    tap("Watch and heart rate")
    check(until(lambda: bpm_on_screen() == 97, 20), "back on the screen: there again, without a tap")
    shell("am broadcast -n test.watch/.Link -a test.watch.LINK --ez on false")
    fenix.set(on=False)
    check(sees("Looking for", 20), "all gone: the app looks for it")
    fenix.set(on=True)
    check(until(lambda: bpm_on_screen() == 97, 60), "it announces itself again: found")
    d.press("back")
    time.sleep(1)


def session():
    """A session."""
    tap("Train")
    el = scroll_to("Handstand, ")
    check(el, "the skills are on Train")
    el.click()
    time.sleep(1)
    el = scroll_to("Add all the Handstand exercises")
    check(el, "a routine to train")
    el.click()
    time.sleep(1)
    d.press("back")
    time.sleep(1)
    fenix.set(on=True, bpm=97)
    seen = len(heard())
    scroll_to("Start My Prehab")
    tap("Start My Prehab")
    check(sees("Leave the session", 30), "the session starts")
    first = until(lambda: posted(seen), 15)
    check(first and first[0][3] == "Done", f"its first step is on the watch: {first[0][:4] if first else None}")
    check(until(lambda: bpm_on_screen() == 97, 60), "the sensor connects by itself: the heart rate is in the header")
    time.sleep(4)
    shot("session")

    # On to the first hold. Then hands off: it ends, the other side follows, then the rest, then the next exercise.
    for _ in range(8):
        up = on_watch()
        if up and up[-1][1].count("Hold the pressure") and up[-1][2] == "Done" and up[-1][0] != "Switch sides":
            break
        before = len(heard())
        press(up[-1][2] if up else "Done")
        until(lambda: posted(before), 12)
    title, text, *_ = on_watch()[-1]
    hold = int(re.search(r"(\d+) s$", text).group(1))
    say(f"  “{title} / {text}”, and nobody touches anything …")
    shot("hold")
    chain, at = [], time.time()
    # Each buzz, and how long after the one before it: the hold · 5 s to switch sides and the other hold · all of the rest but 3 s.
    for expected in (hold, 5 + hold, 15 - 3):
        seen = len(heard())
        got = until(lambda: posted(seen), expected + 15, 0.2)
        chain.append((got[0][1] if got else None, round(time.time() - at, 1), expected))
        at = time.time()
    say(f"  {chain}")
    check([c[0] for c in chain[:2]] == ["Switch sides", "Rest 15 s"] and chain[2][0] not in (None, title), "the timers run out: a buzz for the other side, the rest and the next exercise")
    check(all(abs(took - expected) < 4 for _, took, expected in chain), "each at its time")

    # Straight on with the watch, Done for every step and Start now for the rests, until a long rest near the end.
    say("  the rest of the session from the watch …")
    fenix.set(bpm=101)
    steps = 0
    kinds = set()
    while steps < 45 and not named("Session complete"):
        up = on_watch()
        if not up:
            time.sleep(0.5)
            steps += 0.2
            continue
        title, text, button, _ = up[-1]
        if steps >= 28 and title == "Rest 60 s":
            break
        kinds.add(button)
        before = len(heard())
        press(button)
        moved = until(lambda: posted(before), 12)
        if not moved:
            check(False, f"pressing {button} on “{title} / {text}” did nothing")
            break
        steps += 1
    say(f"  {int(steps)} presses, buttons used: {sorted(kinds)}")
    check(steps >= 28 and kinds == {"Done", "Start now"}, "the watch alone moves the session along")
    check(len(on_watch()) == 1, f"one notification at a time ({len(on_watch())})")
    shot("moved-along")


def put_away():
    """The phone is put away, and taken out again."""
    seen = len(heard())
    d.press("home")
    paused = until(lambda: [p for p in posted(seen) if p[1] == "Session paused"], 15)
    check(paused, "leaving the app: the watch says that the session is paused")
    d.open_notification()
    time.sleep(1.5)
    shot("shade")
    d.press("back")
    open_app()
    check(until(lambda: ("removed", "Session paused") in [h[:2] for h in heard(seen)], 15), "back in the app: the note goes")
    check(sees("Resume", 15), "the session waited")
    seen = len(heard())
    tap("Resume")
    back = until(lambda: posted(seen), 15)
    left = re.match(r"Rest (\d+) s$", back[0][1]) if back else None
    check(left and int(left.group(1)) < 60, f"going on: what is left of the rest is on the watch again ({back[0][:4] if back else None})")


def waiting_rest():
    """A rest that waits for the heart rate."""
    fenix.set(bpm=155)
    until(lambda: bpm_on_screen() == 155, 15)
    waited = False
    for _ in range(14):
        up = on_watch()
        if up and up[-1][2] == "Start now":
            waited = bool(sees("Rest goes on", 75))
            break
        press("Done")
        time.sleep(2.5)
    shot("rest-goes-on")
    check(waited, "a rest that would end goes on while the heart rate is up")
    if waited:
        seen = len(heard())
        fenix.set(bpm=99)
        go = until(lambda: posted(seen), 20)
        check(go and go[-1][3] == "Done", f"it comes down: the watch calls the next set ({go[-1][:4] if go else None})")


def sheet():
    """The settings over the session."""
    tap("Heart rate")
    check(sees("Watch & heart rate", 10), "the settings open over the session")
    shot("sheet")
    d.press("back")
    check(sees("Leave the session", 10) and not named("Buzz on your watch"), "Back closes them, not the session")
    d.press("back")
    question = sees("Leave the session?", 10)
    check(question, "Back again asks before leaving")
    shot("leave")
    if question:
        b = question.info["bounds"]
        check(light((b["left"], b["top"] - 12, b["right"], b["top"] - 4)) < 90, "in a box as dark as the app")
    answer("Keep going")


def finish():
    """To the end."""
    for _ in range(3):
        scroll_to("Finish here")
        tap("Finish here")
        if question("Finish", 4):  # a rest that ends just now moves the button away from the finger
            break
    answer("Finish")
    check(sees("Session complete", 10), "the session is finished")
    check(sees("Average ", 5), "with its heart rate")
    shot("complete")
    check(until(lambda: not on_watch(), 10), f"nothing is left on the watch ({on_watch()})")
    tap("See your progress")
    check(sees("Heart", 10), "Progress has the heart tab")
    tap("Heart")
    shot("heart-tab")
    tap("History")
    tap("My Prehab")
    time.sleep(1)
    shot("history")
    check(sees("Heart rate: average", 10), "and the session its curve")
    check(sees("Right: 30 s", 5) and sees("Left: 30 s", 5), "and the holds that ran out by themselves")


def killed():
    """The phone closes the app in the background: what is left on the watch goes on the next start."""
    tap("Train")
    scroll_to("Start My Prehab")
    tap("Start My Prehab")
    until(lambda: on_watch(), 15)
    seen = len(heard())
    d.press("home")
    until(lambda: [p for p in posted(seen) if p[1] == "Session paused"], 15)
    time.sleep(2)
    shell(f"am kill {APP}")
    time.sleep(2)
    check(not shell(f"pidof {APP}"), "Android closes the app in the background")
    say(f"  still on the watch: {on_watch()}")
    open_app()
    check(sees("Flexibility", 60), "opened again")
    check(until(lambda: not on_watch(), 20), f"nothing old stays on the watch ({on_watch()})")
    shot("reopened")


def human():
    """The demonstration in 3D, in a session. (Animations are off on this phone, so it waits for a tap.)"""
    in_session()
    tap("Play the demonstration")
    demo = d(descriptionContains=" the demonstration")

    box = demo.info["bounds"]
    box = (box["left"], box["top"], box["right"], box["bottom"])
    seen = until(lambda: skin(box) > 0.03, 45, 1.5)
    shot("human")
    check(seen, f"the human demonstrates ({skin(box):.0%} of the picture is skin)")


def screen():
    """What is on the screen now, as a picture (the emulator can be without a display for a moment)."""
    for _ in range(3):
        try:
            return d.screenshot().convert("RGB")
        except Exception as e:
            say(f"  (no picture yet: {e})")
            time.sleep(3)
    return d.screenshot().convert("RGB")


def skin(box):
    """How much of a part of the screen has the colour of skin: the 3D figure is a human, the drawn one is grey."""
    picture = screen().crop(box).resize((200, 150))
    pixels = list(picture.getdata())
    return sum(r > 90 and r - b > 45 and r > g > b for r, g, b in pixels) / len(pixels)


def band(box):
    """How much of a part of the screen has the colour of a resistance band: yellower than skin, and than any light on it."""
    pixels = list(screen().crop(box).resize((400, 300)).getdata())
    return sum(r > 110 and r >= g > 0.74 * r and b < 0.62 * g for r, g, b in pixels) / len(pixels)


def light(box):
    """How light a part of the screen is at its lightest, 0–255."""
    return max(max(p) for p in screen().crop(box).resize((60, 20)).getdata())


def clear_top():
    """Nothing of the page between the phone's clock and its icons."""
    w, h = d.window_size()
    return light((int(w * 0.3), 0, int(w * 0.45), int(h * 0.04))) < 40


def tabs():
    """The tabs on screen, from left to right."""
    w, h = d.window_size()
    found = [e.info for e in d(textMatches="^(Train|Exercises|Body|Progress)$")]
    return [i["text"] for i in sorted(found, key=lambda i: i["bounds"]["left"]) if i["bounds"]["top"] > h * 0.85]


def tabs_shown():
    """How many sets of tabs are on screen (0 on a page over them)."""
    return len(tabs()) / 4


def places():
    """Every page."""
    w, h = d.window_size()
    shot("train")
    check(skin((0, int(h * 0.1), w // 3, int(h * 0.5))) > 0.03, "Train has the pictures of its programs")
    check(tabs_shown() == 1, f"one set of tabs ({tabs_shown()})")
    tap("Flexibility: ")
    check(sees("Pike & Hamstrings.", 10), "a program lists its tracks")
    shot("program")
    tap("Pike & Hamstrings.")
    check(sees("Level test", 10), "an untested track opens on its test")
    check(tabs_shown() == 0, "a page covers the tabs")
    shot("track")
    el = scroll_to("Start level 1 of Pike")
    check(el, "with the levels below")
    shot("track-level")
    d.press("back")
    d.press("back")
    time.sleep(1)
    tap("Exercises")
    check(sees("Strength, 148 exercises", 15) and named("Release, 45 exercises"), "Exercises says how many there are of each")
    time.sleep(1)
    shot("exercises")
    check(skin((0, int(h * 0.35), w // 3, int(h * 0.85))) > 0.02, "each with its picture")
    tap("Search")
    time.sleep(3)  # the keyboard comes up
    shell("input text subscap")  # letter by letter, much faster than a thumb
    typed = until(lambda: d(className="android.widget.EditText").get_text() == "subscap", 20)
    check(typed, f"the search keeps every letter ({d(className='android.widget.EditText').get_text()})")
    check(sees("Subscapularis Armpit Release, ", 15), "and finds it")
    d.press("back")  # the keyboard
    time.sleep(1)
    shot("search")
    tap("Subscapularis Armpit Release, ")
    demo = sees("Play the demonstration", 15) or sees("Pause the demonstration", 5)
    check(demo, "an exercise has its page")
    box = demo.info["bounds"]
    box = (box["left"], box["top"], box["right"], box["bottom"])
    check(skin(box) > 0.05, "which shows a picture before anything plays")
    shot("exercise-still")
    if named("Play the demonstration"):
        tap("Play the demonstration")
    # Its first 3D picture takes this phone, which draws without a graphics chip, up to half a minute.
    check(sees("Pause the demonstration", 60), "a tap plays it")
    time.sleep(6)
    check(skin(box) > 0.05, "in 3D")
    shot("exercise-plays")
    d.swipe(w // 2, int(h * 0.75), w // 2, int(h * 0.25), 0.3)
    time.sleep(1)
    shot("exercise-guide")
    check(clear_top(), "what scrolls away doesn't show under the clock")
    el = scroll_to("Subscapularis", exactly=True)
    check(el, "it names the muscles it works")
    shot("exercise-end")
    el.click()
    check(sees("Strengthen", 15), "a muscle has its page")
    time.sleep(6)
    shot("muscle")
    tap("Chain")
    time.sleep(1)
    shot("muscle-chain")
    tap("Anatomy")
    time.sleep(1)
    shot("muscle-anatomy")
    tap("Pain")
    time.sleep(1)
    shot("muscle-pain")
    check(clear_top(), "nor here")
    for _ in range(3):
        d.swipe(w // 2, int(h * 0.3), w // 2, int(h * 0.8), 0.3)
    time.sleep(1)
    tap("Show it on the Body tab")
    check(sees("Clear selection", 40), "from there to the 3D body")
    time.sleep(6)
    check(tabs_shown() == 1, f"with one set of tabs, not a second one on top ({tabs_shown()})")
    shot("body")
    tap("Clear selection")
    time.sleep(2)
    shot("body-front")
    tap("Show as a list")
    time.sleep(1)
    shot("body-list")
    tap("Show the 3D body")
    d.press("back")
    time.sleep(1)
    check(sees("Flexibility: ", 10), "Back from a tab goes to Train")
    tap("Progress")
    time.sleep(1)
    shot("progress")
    tap("About the app")
    check(sees("Version ", 10), "About has the version")
    shot("about")
    d.press("back")
    time.sleep(1)
    tap("Train")
    el = scroll_to("Handstand, ")
    el.click()
    time.sleep(1)
    shot("skill")
    el = scroll_to("Wall-Facing", swipes=4) or scroll_to("Prone Y-Raise", swipes=6)
    check(el, "a skill lists its exercises")
    el.click()
    check(sees("Start ", 10), "each with its page")
    time.sleep(1)
    shot("exercise-in-skill")


def one_exercise():
    """One exercise on its own."""
    tap("Start ")
    check(sees("Leave the session", 30), "it can be done on its own")
    time.sleep(3)
    shot("one-exercise")
    d.press("back")
    if sees("Leave the session?", 10):
        answer("Leave") if d(textMatches="(?i)^leave$").exists else answer("Discard")
    check(sees("Start ", 10), "and leaving it comes back to its page")
    for _ in range(4):
        if tabs_shown():
            break
        d.press("back")
        time.sleep(1)
    check(tabs_shown() == 1, "Back, and back again, ends at the tabs")
    tap("Train")


def mix():
    """The finder: exercises that do two things at once, one after the other in 3D, a routine of them, pairs in turns, and
    three of the new ones."""
    w, h = d.window_size()
    tap("Exercises")
    if sees("Clear search", 3):  # the last search is still there
        tap("Clear search")
    to_top()
    tap("Mobility, 146 exercises")
    tap("Strength, 43 exercises")
    check(sees("43 exercises do both at once", 10), "mobility and strength: 43 exercises do both at once")
    check(sees("Cossack Squat, strength + mobility, ", 10), "the best first, and each says that it trains both")
    check(named("Power, 0 exercises") and not named("Power, 0 exercises").info["enabled"], "what would leave nothing is off")
    time.sleep(1.5)
    shot("finder-both")
    check(skin((0, int(h * 0.55), w // 3, int(h * 0.88))) > 0.02, "with their pictures")
    stage = (0, int(h * 0.08), w, int(h * 0.42))
    tap("Watch all 43 ")
    check(sees("1 of 43", 15) and sees("Cossack Squat", 5), "“Watch all 43” opens the first")
    if sees("Play the demonstration", 5):
        tap("Play the demonstration")
    check(sees("Pause the demonstration", 60), "it plays")
    time.sleep(6)
    shot("finder-watch-1")
    check(skin(stage) > 0.02, "in 3D")
    tap("Next: Deep Split Squat")
    asked = time.time()
    check(sees("2 of 43", 10) and sees("Deep Split Squat", 2), "“Next” goes on to the second")
    check(time.time() - asked < 6, f"at once ({time.time() - asked:.1f} s)")
    if sees("Play the demonstration", 3):
        tap("Play the demonstration")
    time.sleep(3)
    shot("finder-watch-2")
    check(skin(stage) > 0.01 and named("Pause the demonstration"), "in the same view, and it plays")
    for _ in range(6):
        tap("Next: ")
    check(sees("8 of 43", 15), "six more, one tap after the other")
    time.sleep(3)
    shot("finder-watch-8")
    check(skin(stage) > 0.01, "and there is the eighth")
    tap("Previous: ")
    check(sees("7 of 43", 10), "and one back")
    d.press("back")
    check(sees("43 exercises do both at once", 10), "Back leads to the list, with the same choices")
    tap("Back")
    check(sees("20 exercises do all of it at once", 10), "with the back too: 20")
    tap("Make a routine of 6 ")
    check(sees("Start Strength + Mobility · Back", 15) and named("Dumbbell Pullover, "), "a tap makes a routine of six of them")
    time.sleep(1)
    shot("finder-routine")
    tap("Start Strength + Mobility · Back")
    check(sees("Leave the session", 30) and sees("Prone Swimmers", 5), "it can be trained")
    time.sleep(2)
    shot("finder-session")
    d.press("back")
    check(sees("Leave the session?", 10), "Back asks")
    answer("Leave") if d(textMatches="(?i)^leave$").exists else answer("Discard")
    check(sees("Start Strength + Mobility · Back", 10), "and leads to the routine again")
    d.press("back")
    check(sees("20 exercises do all of it at once", 10), "then to what was chosen")
    tap("Clear the choices")
    tap("Stability, 108 exercises")
    tap("Back")
    check(sees("41 exercises do both at once", 10) and sees("Bird Dog, stability, ", 5), "stability and the back: 41, Bird Dog first")
    shot("finder-stability-back")
    tap("Clear the choices")
    tap("Release, 45 exercises")
    tap("Strength, 30 pairs")
    check(sees("No one exercise does both. 30 pairs do it in turns", 10), "a massage and strength: no one exercise does both, pairs do")
    check(sees("Glute & Piriformis Ball Release, ", 5) and sees("Glute Bridge, ", 5), "the release, then the work for the same muscle")
    time.sleep(1.5)
    shot("finder-turns")
    tap("Clear the choices")
    for word, name, ready in (("get-up", "Turkish Get-Up", "routine"), ("taps", "Handstand Shoulder Taps", "Advanced. First be able to do"), ("frog", "Deep Frog Jump", None)):
        tap("Search")
        time.sleep(3)
        shell(f"input text {word}")
        check(sees(f"{name}, ", 20), f"{name} is there")
        d.press("back")  # the keyboard
        time.sleep(1)
        tap(f"{name}, ")
        if sees("Play the demonstration", 10):
            tap("Play the demonstration")
        check(sees("Pause the demonstration", 60), "it plays")
        time.sleep(4)
        for i in range(4):
            time.sleep(2.2)
            shot(f"{word}-{i + 1}")
        check(skin(stage) > 0.02, "a human does it, in 3D")
        if ready and ready != "routine":
            check(scroll_to(ready), "an advanced one says what to be able to do first")
        elif ready:
            el = scroll_to(f"Choose routines for {name}")
            check(el, "with a routine there, “Add to routine” asks which")
            el.click()
            check(sees("Strength + Mobility · Back", 5) and named("My Prehab"), "this one, or a list of your own")
            tap("Strength + Mobility · Back")
            check(sees("In my routine", 5), "a tick puts it in")
            shot("finder-choose-routine")
        d.press("back")
        time.sleep(1)
        tap("Clear search")
    tap("Train")
    el = scroll_to("Strength + Mobility · Back, 7 exercises")
    check(el, "the routine is on Train, with seven now")
    shot("finder-train")
    el.click()
    tap("Delete Strength + Mobility · Back")
    check(question("Delete"), "deleting it asks")
    answer("Delete")
    check(until(lambda: tabs_shown() == 1, 10) and not named("Strength + Mobility · Back, "), "and it is gone")
    to_top()


def gear():
    """With what: a band on the barbell, the same movement without it, the weight of the bar, a muscle's drills with what
    is at hand."""
    w, h = d.window_size()
    stage = (0, int(h * 0.08), w, int(h * 0.42))

    def plays(what, name, pictures=1):
        """The demonstration runs, in 3D; how much of it is a band."""
        if sees("Play the demonstration", 4):
            tap("Play the demonstration")
        check(sees("Pause the demonstration", 60), f"{what}: it plays")
        time.sleep(4)
        for i in range(pictures):
            time.sleep(1.5)
            shot(f"{name}-{i + 1}")
        check(skin(stage) > 0.01, "in 3D")
        return band(stage)

    tap("Exercises")
    if sees("Clear search", 3):  # the last search is still there
        tap("Clear search")
    to_top()
    if named("Clear the choices"):
        tap("Clear the choices")
    tap("Bands")
    check(sees("62 exercises", 10), "with bands: 62 exercises")
    tap("Barbell")
    check(sees("9 exercises use both at once", 10) and sees("Banded Back Squat, ", 5), "with a barbell too: 9 lifts with a band on the bar")
    time.sleep(1.5)
    shot("gear-finder")
    tap("Watch all 9 ")
    check(sees("1 of 9", 15) and sees("Banded Back Squat", 5), "“Watch all 9” opens the first")
    on = plays("the squat with bands", "gear-squat-band", 2)
    check(on > 0.001, f"the bands are on the bar ({on:.4f})")
    tap("Do it with: Barbell")
    check(sees("Barbell Back Squat", 10) and named("1 of 9"), "a tap takes them off")
    off = plays("the barbell alone", "gear-squat-bar")
    check(off < on / 4, f"and they are gone ({off:.4f})")
    tap("Next: ")
    check(sees("2 of 9", 10) and sees("Banded Barbell Curl", 5), "the list goes on with bands")
    d.press("back")
    check(sees("9 exercises use both at once", 10), "Back leads to the list")
    tap("Clear the choices")

    tap("Search")
    time.sleep(3)
    shell("input text marine%spress")
    check(sees("Banded Landmine Press, ", 20) and named("Banded Military Press, "), "“marine press” finds the landmine and the military press, with a band too")
    d.press("back")  # the keyboard
    time.sleep(1)
    shot("gear-search")
    tap("Banded Landmine Press, ")
    on = plays("the landmine press with a band", "gear-landmine-band", 4)
    check(on > 0.0005, f"the band runs from the bar to the foot ({on:.4f})")
    for label, name in (("Landmine", "Landmine Press"), ("Barbell + band", "Banded Military Press"), ("Dumbbells + band", "Banded Dumbbell Press"), ("Band", "Band Overhead Press"), ("Landmine + band", "Banded Landmine Press")):
        tap(f"Do it with: {label}")
        check(sees(name, 10), f"{label}: {name}")
        plays(name, f"gear-{label.lower().replace(' + ', '-')}")
    tap("Start Banded Landmine Press")
    check(sees("Leave the session", 30), "it can be trained")
    check(scroll_to("Bar + plates"), "a session asks for the weight of the bar")
    tap("Heavier")
    check(sees("Weight: 20 kg", 5), "from the empty bar")
    tap("Heavier")
    check(sees("Weight: 22.5 kg", 5), "up in small plates")
    shot("gear-session")
    d.press("back")
    if sees("Leave the session?", 10):
        answer("Leave") if d(textMatches="(?i)^leave$").exists else answer("Discard")
    check(sees("Do it with", 10), "and it ends where it began")
    d.press("back")
    time.sleep(1)
    tap("Clear search")

    tap("Search")
    time.sleep(3)
    shell("input text deltoid")
    check(sees("Deltoid", 20), "a muscle")
    d.press("back")
    time.sleep(1)
    el = d(description="Deltoid")
    el.click() if el.exists else tap("Deltoid")
    check(scroll_to("Drills with: Bands", 8), "its page offers the equipment")
    tap("Drills with: Bands")
    tap("Drills with: Barbell")
    check(scroll_to("Banded Military Press, ", 8), "with bands and a barbell: the banded military press first")
    time.sleep(1)
    shot("gear-muscle")
    el = scroll_to("Start the strengthening drills for the deltoid", 3)
    if not el:
        to_top()
        el = scroll_to("Start the strengthening drills for the deltoid")
    el.click()
    check(sees("Strengthen · Deltoid · Bands + Barbell", 30), "they make a session of their own")
    time.sleep(2)
    shot("gear-muscle-session")
    d.press("back")
    if sees("Leave the session?", 10):
        answer("Leave") if d(textMatches="(?i)^leave$").exists else answer("Discard")
    check(scroll_to("Suggested drills", 2) or (to_top(), scroll_to("Suggested drills"))[1], "back on the muscle's page")
    tap("Suggested drills")
    d.press("back")
    time.sleep(1)
    if sees("Clear search", 3):
        tap("Clear search")
    to_top()


def muscle():
    """The muscle page's 3D view: a muscle of the forearm on its own, its tendon, ligaments, and turning it."""
    w, h = d.window_size()
    tap("Exercises")
    sees("Strength, ", 15)
    d(className="android.widget.EditText").click()
    shell("input text wrist")
    check(sees("Wrist & finger flexors", 15), "the search finds the wrist flexors")
    d.press("back")
    time.sleep(1)
    tap("Wrist & finger flexors")
    check(sees("Strengthen", 20), "they have their page")
    time.sleep(14)
    shot("flexors")
    stage = lambda: d.screenshot().convert("L").crop((int(w * 0.1), int(h * 0.3), int(w * 0.9), int(h * 0.5))).resize((40, 40))
    change = lambda a, b: sum(abs(x - y) for x, y in zip(a.getdata(), b.getdata())) / 1600
    a, y = stage(), named("Best view").info["bounds"]["top"]
    d.swipe(int(w * 0.3), int(h * 0.4), int(w * 0.7), int(h * 0.4), 0.6)
    time.sleep(4)
    b = stage()
    check(change(a, b) > 4 and named("Best view").info["bounds"]["top"] == y, f"a finger sideways turns it and the page stays ({change(a, b):.1f})")
    shot("flexors-turned")
    d.swipe_points([(int(w * 0.35), int(h * 0.36)), (int(w * 0.45), int(h * 0.36)), (int(w * 0.5), int(h * 0.36)), (int(w * 0.5), int(h * 0.46))], 0.3)
    time.sleep(4)
    check(change(b, stage()) > 2 and named("Best view").info["bounds"]["top"] == y, "then up and down too, and the page doesn't take it away")
    shot("flexors-tilted")
    tap("Best view")
    time.sleep(4)
    check(change(a, stage()) < 5, "and back to the best view")
    tap("Show the ligaments")
    time.sleep(5)
    shot("flexors-ligaments")
    check(sees("Ligaments", 5), "the ligaments are named")
    tap("TrP1 ")
    time.sleep(4)
    shot("flexors-point")
    d.swipe(w // 2, int(h * 0.48), w // 2, int(h * 0.3), 0.3)
    time.sleep(1)
    check(not named("Best view") or named("Best view").info["bounds"]["top"] < y, "a finger that starts upward scrolls the page")
    d.press("back")
    time.sleep(1)


def leaving():
    """Leaving a page while its demonstration plays: the app goes on at once, however slow the phone draws."""
    tap("Exercises")
    if sees("Clear search", 3):  # the last search is still there
        tap("Clear search")
    tap("Search")
    time.sleep(3)
    shell("input text taps")
    check(sees("Handstand Shoulder Taps, ", 20), "an exercise with a demonstration")
    d.press("back")  # the keyboard
    time.sleep(1)
    for seconds in (15, 35):
        tap("Handstand Shoulder Taps, ")
        if sees("Play the demonstration", 10):
            tap("Play the demonstration")
        check(sees("Pause the demonstration", 60), "it plays")
        time.sleep(seconds)
        d.press("back")
        left = time.time()
        there = until(lambda: d(description="Clear search").exists, 120, 0.2)  # no answer while the app stands still
        took = time.time() - left
        shot(f"left-after-{seconds}")
        check(there and took < 5, f"after {seconds} s of it, the list answers {took:.1f} s later")
    tap("Clear search")
    tap("Train")


def on_the_phone(until_text, most=30):
    """Moves a session along with the buttons on the phone until something is on screen."""
    for _ in range(most):
        if named(until_text):
            return True
        button = named("Done, next step") or named("Skip the rest") or named("Skip this step")
        if not button:
            time.sleep(0.5)
            continue
        button.click()
        time.sleep(0.5)
    return bool(named(until_text))


def hybrid():
    """The Hybrid program: a level test, a superset with dumbbells, a circuit, and an explosive demo in 3D."""
    w, h = d.window_size()
    tap("Train")
    to_top()
    tap("Hybrid: ")
    check(sees("Take the level test of Push & Press", 10), "the first day starts with its test")
    check(named("Day 4: Full Body & Engine"), "four training days")
    time.sleep(1)
    shot("hybrid")
    tap("Take the level test of Push & Press")
    check(sees("Level test", 10), "the test of the day")
    el = scroll_to("10–20: level 2")
    check(el, "with its three answers")
    el.click()
    check(sees("Level 2 · Fast and strong", 10) and sees("Your level", 5), "the answer sets the level")
    el = scroll_to("Superset · 3 rounds")
    check(el, "supersets are marked")
    shot("hybrid-day")
    d.press("back")
    d.press("back")
    time.sleep(1)
    check(named("Hybrid: ") and "Next · Push & Press" in named("Hybrid: ").info["contentDescription"], "Train says which day is next")
    shot("hybrid-train")
    tap("Start Push & Press")
    check(sees("Leave the session", 30), "the day starts")
    check(on_the_phone("Up next: Explosive Push-Up", 10), "after a warm-up comes the fast work")
    tap("Skip the rest")
    time.sleep(5)
    shot("hybrid-power")
    check(on_the_phone("Each dumbbell", 14), "then the first superset, with dumbbells")
    for _ in range(4):
        tap("Heavier")
    check(sees("Weight: 8 kg each", 5), "the weight goes up by one at a time")
    named("Heavier").long_click(1.5)
    time.sleep(0.6)
    weight = named("Weight: ").info["contentDescription"]
    time.sleep(1)
    kg = float(re.search(r"[\d.]+", weight).group())
    check(10 <= kg <= 40 and named("Weight: ").info["contentDescription"] == weight, f"held down it goes on, until it is let go ({weight})")
    tap("Play the demonstration")
    check(sees("Pause the demonstration", 60), "its demo plays")
    time.sleep(8)
    shot("hybrid-weight")
    check(skin((0, int(h * 0.12), w, int(h * 0.55))) > 0.03, "a human lifts them")
    tap("Done, next step")
    check(sees("Up next: Decline Push-Up", 5), "its other exercise follows")
    tap("Skip the rest")
    check(sees("Set 1 of 3 · Superset 2 of 2", 5), "as the second half of the superset")
    tap("Done, next step")
    tap("Skip the rest")
    check(sees(weight, 5), "back at the first one, the weight is still there")
    d.press("back")
    check(sees("Leave the session?", 10), "Back asks")
    answer("Save & leave")
    check(sees("Saved session", 10) or sees("SAVED SESSION", 3), "a day left in the middle waits on Train")
    shot("hybrid-saved")
    tap("Continue")
    check(sees("Leave the session", 20) and sees("Set 2 of 3 · Superset 1 of 2", 10) and named(weight), "and goes on at the same set, with the same weight")
    d.press("back")
    check(sees("Leave the session?", 10), "Back asks again")
    answer("Discard")
    time.sleep(1)
    tap("Hybrid: ")
    tap("Day 4: Full Body & Engine")
    el = scroll_to("Start level 1 of Full Body")
    check(el, "any day can be started")
    el = scroll_to("Circuit · 3 rounds")
    check(el, "the last one ends in a circuit")
    shot("hybrid-circuit")
    for _ in range(4):
        if tabs_shown():
            break
        d.press("back")
        time.sleep(1)
    tap("Exercises")
    if sees("Clear search", 3):  # the last search is still there
        tap("Clear search")
    tap("Search")
    time.sleep(3)
    shell("input text muscle-up")
    check(sees("Bar Muscle-Up, ", 20), "the muscle-up is an exercise now")
    d.press("back")
    time.sleep(1)
    tap("Bar Muscle-Up, ")
    if sees("Play the demonstration", 10):
        tap("Play the demonstration")
    check(sees("Pause the demonstration", 60), "it plays")
    for i in range(4):
        time.sleep(1.7)
        shot(f"muscle-up-{i + 1}")
    for _ in range(4):
        if tabs_shown():
            break
        d.press("back")
        time.sleep(1)
    tap("Train")


def hebrew():
    """On a phone set to Hebrew: the app is in English, so it reads from left to right there too."""
    w, h = d.window_size()
    shell(f"am force-stop {APP}")
    shell(f"cmd locale set-app-locales {APP} --user 0 --locales he-IL")
    say(f"  {shell(f'cmd locale get-app-locales {APP} --user 0')}")
    open_app()
    check(sees("Flexibility", 60), "it starts")
    time.sleep(3)
    shot("hebrew-train")
    check(tabs() == ["Train", "Exercises", "Body", "Progress"], f"the tabs are in their order ({tabs()})")
    tap("Exercises")
    if sees("Clear search", 3):
        tap("Clear search")
    tap("Mobility, 146 exercises")
    tap("Strength, 43 exercises")
    time.sleep(1.5)
    shot("hebrew-finder")
    check(named("Strength, 43 exercises").info["bounds"]["left"] < named("Mobility, 43 exercises").info["bounds"]["left"], "so is what to choose from")
    tap("Cossack Squat, ")
    check(sees("Start ", 15) and named("Back").info["bounds"]["right"] < w / 2, "the way back is on the left")
    time.sleep(1)
    shot("hebrew-exercise")
    tap("Start ")
    check(sees("Leave the session", 30), "a session runs")
    time.sleep(3)
    shot("hebrew-session")
    d.press("back")
    if sees("Leave the session?", 10):
        answer("Leave") if d(textMatches="(?i)^leave$").exists else answer("Discard")
    check(sees("Start ", 10), "and ends")
    shell(f"am force-stop {APP}")
    shell(f"cmd locale set-app-locales {APP} --user 0 --locales ''")


def run(part, again=None):
    """One part of the test. If it can't go on, the rest still gets its chance, from a fresh start of the app."""
    say(f"── {part.__doc__}")
    try:
        part()
        return True
    except (SystemExit, Exception) as e:
        check(False, f"{part.__name__}: {type(e).__name__} {e}")
        shell(f"am force-stop {APP}")
        open_app()
        sees("Flexibility", 60)
        time.sleep(2)
        if again:
            again()
        return False


def in_session():
    """Back into a session, with the sensor connected."""
    tap("Train")
    scroll_to("Start My Prehab")
    tap("Start My Prehab")
    if sees("Start over", 5):
        tap("Start over")
    sees("Leave the session", 20)
    time.sleep(3)


try:
    run(start)
    if ONLY:
        for name in ONLY:
            run(globals()[name])
    else:
        if run(places):
            run(one_exercise)
        run(mix)
        run(gear)
        run(leaving)
        run(muscle)
        run(hybrid)
        run(buzz)
        if run(sensor):
            run(own_link)
        if run(session, in_session) or named("Leave the session"):
            run(put_away, in_session)
            run(waiting_rest, in_session)
            run(sheet, in_session)
            run(finish)
        run(killed)
        run(human)
        run(hebrew)
    check(not crashed(), "no crash in all of this")
finally:
    say(f"  the watch got {len(posted())} notifications")
    (OUT / "watch.log").write_text("\n".join("|".join(h) for h in heard()))
    (OUT / "logcat.txt").write_text(adb("logcat", "-d", timeout=120))
    for name, command in {"bluetooth": "dumpsys bluetooth_manager", "notification": "dumpsys notification --noredact", "package": f"dumpsys package {APP}"}.items():
        (OUT / f"{name}.txt").write_text(shell(command))
    if crashed():
        # What led to it: the app's own lines, and Android's report.
        lines = adb("logcat", "-d", timeout=120).splitlines()
        wanted = [line for line in lines if re.search(r"ReactNative|AndroidRuntime|libc  |DEBUG |ExpoModules|hermes|Expo|SoLoader|unknown:", line)]
        print("\n".join(wanted[:160]), flush=True)
    for s in (fenix, strap):
        s.process.kill()

print(f"\n{len(problems)} problems" + "".join(f"\n  ✖ {p}" for p in problems))
sys.exit(1 if problems else 0)

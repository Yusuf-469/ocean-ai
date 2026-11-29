"""Streamlit Community Cloud entry point: a free, read-only showcase of the two demo runs.

Community Cloud serves one Streamlit process and no other port, so the React app (which calls
the API from the browser) can't run there. This page reads the same run folders and chats with
the same shipped agents in-process. Starting new runs stays local.

Secrets (app settings -> Secrets):
    GROQ_API_KEY = "..."
"""

import json
import os
import time
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

REPO = "https://github.com/Yusuf-469/ocean-ai"
FULL_UI = "https://forgeai-seven-pied.vercel.app"
SHOWCASE = Path(__file__).parent / "showcase"
STAGE_LABELS = {"intake": "Intake", "requirements": "Data readiness", "blueprint": "Blueprint", "test_forge": "Test forge",
                "quality_lab": "Quality lab", "repair_loop": "Repair loop", "ship": "Ship"}
CHAT_LIMIT = 20  # questions per minute per visitor, same as the API


def _export_secrets() -> None:
    try:
        for key, value in st.secrets.items():
            if isinstance(value, str):
                os.environ.setdefault(key.upper(), value.strip())
    except FileNotFoundError:  # no secrets file: running locally with .env
        pass


_export_secrets()
os.environ.setdefault("LLM_PROVIDER", "groq")
os.environ.setdefault("AGENT_PROVIDER", "groq")  # no Ollama on the host; README notes the model difference

from api.app import RUNS, get_run, list_agents, load_agent  # noqa: E402  (needs the env above)
from forgeai.core.llm import ProviderError  # noqa: E402


def read_json(run_id: str, name: str) -> dict:
    return json.loads((RUNS / run_id / name).read_text(encoding="utf-8"))


def camcorder() -> None:
    """The portfolio's look: styles, then a hidden component whose script adds the motion to the page."""
    st.markdown(f"<style>{(SHOWCASE / 'style.css').read_text(encoding='utf-8')}</style>", unsafe_allow_html=True)
    code = json.dumps((SHOWCASE / "effects.js").read_text(encoding="utf-8"))
    # the component frame only plants the script in the page once; it then runs in the page's own window
    components.html(f"""<script>
      const page = window.parent;
      if (!page.__forgeFx) {{ const s = page.document.createElement("script"); s.textContent = {code}; page.document.head.appendChild(s); }}
    </script>""", height=0)


def forge_line(run_id: str) -> None:
    """The run replayed as the 3D forge line, from its recorded stage states and graded tests."""
    stages = get_run(run_id)["stages"]
    data = {"stages": [{"id": k, "label": STAGE_LABELS.get(k, k), "state": v} for k, v in stages.items()],
            "tiles": [bool(case["passed"]) for case in read_json(run_id, "results_final.json")]}
    page = (SHOWCASE / "forge_line.html").read_text(encoding="utf-8").replace("__DATA__", json.dumps(data))
    components.html(page, height=380)


def allowed() -> bool:
    now = time.monotonic()
    log = [t for t in st.session_state.get("asked", []) if now - t < 60]
    st.session_state.asked = log + [now]
    return len(log) < CHAT_LIMIT


def results(run_id: str) -> None:
    card = read_json(run_id, "scorecard.json")
    final, cases = card["final"], card["cases"]
    low, high = final["holdout"]["ci95"]
    a, b, c = st.columns(3)
    a.metric("Holdout passed", f'{final["holdout"]["passed"]}/{final["holdout"]["total"]}',
             help=f"95% Wilson interval {low:.0%}–{high:.0%}. Never used to pick a patch.")
    b.metric("Dev passed", f'{final["dev"]["passed"]}/{final["dev"]["total"]}')
    c.metric("Test cases", cases["total"], help=f'{cases["dropped_during_generation"]} dropped while generating')
    st.caption(f'Repair loop stopped: {card["stopped_because"]}.')
    st.dataframe(card["iterations"], hide_index=True, width="stretch",
                 column_order=["iteration", "dev", "holdout", "patch", "accepted"])
    with st.expander("Full release report"):
        st.markdown((RUNS / run_id / "report.md").read_text(encoding="utf-8"))


EXAMPLES = {  # one the documents answer, one they deliberately don't
    "procurement": ["What is the price of the starting air valve for the 6S50MC-C?",
                    "What customs duty will I pay to import it into India?"],
    "hr": ["How many days of annual leave do I get each year?", "What salary band is grade M2 in?"],
}


def chat(run_id: str) -> None:
    if not os.environ.get("GROQ_API_KEY"):
        st.error("GROQ_API_KEY is missing from the app's secrets, so the agent can't answer.")
        return
    history = st.session_state.setdefault(f"chat-{run_id}", [])
    picked = None
    columns = st.columns(len(EXAMPLES.get(run_id, [])) or 1)
    for column, example in zip(columns, EXAMPLES.get(run_id, [])):
        if column.button(example, key=f"ex-{run_id}-{example}", width="stretch"):
            picked = example
    # the conversation scrolls inside this box and the input sits right under it, so answers stay in view
    box = st.container(height=420)
    question = st.chat_input("Ask the agent about its documents") or picked
    with box:
        if not history and not question:
            st.caption("Ask anything the documents cover, or something they don't: it should decline instead of guessing.")
        for turn in history:
            with st.chat_message(turn["role"]):
                st.markdown(turn["content"])
                if turn.get("note"):
                    st.caption(turn["note"])
        if not question:
            return
        st.chat_message("user").markdown(question)
        if not allowed():
            st.warning("Too many questions in a minute. Wait a moment and try again.")
            return
        with st.chat_message("assistant"), st.spinner("Thinking..."):
            try:
                reply = load_agent(run_id).ask(question[:1000], history[-12:])["answer"]
            except ProviderError:
                st.error("The model didn't respond (the free Groq quota may be used up). Try again later.")
                return
            text = reply["clarification_question"] or reply["answer"]
            st.markdown(text)
            notes = [f"Sources: {', '.join(reply['citations'])}" if reply["citations"] else "",
                     f"Tools: {', '.join(dict.fromkeys(reply['tools_used']))}" if reply["tools_used"] else "",
                     f"Declined: {reply['refusal_reason']}" if reply["refused"] and reply["refusal_reason"] else ""]
            note = " · ".join(n for n in notes if n)
            if note:
                st.caption(note)
    history += [{"role": "user", "content": question}, {"role": "assistant", "content": text, "note": note}]


st.set_page_config(page_title="ForgeAI", page_icon=":material/construction:", layout="wide")
camcorder()
st.title("ForgeAI")
st.write("Give it documents and a one-line brief; it builds a grounded agent, writes its own tests, "
         "repairs it in a loop and ships it with a scorecard. These are two real runs. "
         f"[Open the full interface]({FULL_UI}) · new runs run locally: [source and setup]({REPO}).")

agents = list_agents()
if not agents:
    st.error("No shipped runs found in runs/.")
    st.stop()
names = {a["name"]: a for a in agents}
picked = names[st.selectbox("Agent", list(names))]
st.caption(f'{picked["description"]}  \nKnows: {", ".join(picked["sources"])} · '
           f'Tools: {", ".join(picked["tools"]) or "none"}')
forge_line(picked["run_id"])
results_tab, chat_tab = st.tabs(["Results", "Chat"])
with results_tab:
    results(picked["run_id"])
with chat_tab:
    chat(picked["run_id"])

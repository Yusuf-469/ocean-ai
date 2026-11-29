"""Today's date, so an agent can answer 'how many days until…' without guessing."""

from datetime import date, datetime


def run(arguments: dict, context: dict) -> dict:
    today = context.get("today") or date.today()  # tests pin the date through the context
    result = {"today": today.isoformat(), "weekday": today.strftime("%A")}
    target = arguments.get("days_until")
    if target:
        result["days_until"] = (datetime.strptime(target, "%Y-%m-%d").date() - today).days
    return result

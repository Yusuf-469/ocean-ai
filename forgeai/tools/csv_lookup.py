"""Filtered lookups over the CSV files an agent was built from.

The model never writes code or SQL. It sends a small filter object; column
names are checked against the real table and operators against a fixed list,
then pandas does the work.

    {"table": "catalogue.csv",
     "filters": [{"column": "engine_model", "op": "contains", "value": "MAN B&W"}],
     "columns": ["part_no", "unit_price_usd"], "limit": 5}
"""

import json

import pandas as pd

OPS = ("equals", "contains", "gt", "gte", "lt", "lte")
MAX_LIMIT = 20


def run(arguments: dict, context: dict) -> dict:
    tables: dict[str, pd.DataFrame] = context["tables"]
    if not tables:
        raise ValueError("this agent has no tables")
    name = arguments.get("table") or next(iter(tables))
    if name not in tables:
        raise ValueError(f"unknown table '{name}'. Available: {sorted(tables)}")
    table = tables[name]
    lookup = {c.lower(): c for c in table.columns}

    mask = pd.Series(True, index=table.index)
    for item in _list(arguments, "filters"):
        if not isinstance(item, dict):
            raise ValueError('each filter must be an object: {"column": ..., "op": ..., "value": ...}')
        column = lookup.get(str(item.get("column", "")).lower())
        if column is None:
            raise ValueError(f"unknown column '{item.get('column')}'. Columns: {list(table.columns)}")
        op = item.get("op") or "contains"  # a filter without an op means "has this text", not an exact match
        if op not in OPS:
            raise ValueError(f"unknown op '{op}'. Use one of {OPS}")
        mask &= _match(table[column], op, str(item.get("value", "")))

    wanted = [lookup[str(c).lower()] for c in _list(arguments, "columns") if str(c).lower() in lookup] or list(table.columns)
    limit = max(1, min(int(arguments.get("limit") or 10), MAX_LIMIT))
    found = table[mask]
    return {
        "table": name,
        "matched": int(len(found)),
        "rows": found[wanted].head(limit).to_dict(orient="records"),
        "truncated": len(found) > limit,
    }


def _list(arguments: dict, key: str) -> list:
    """Small models often send a list as a JSON string ('[{"column": ...}]'); accept both."""
    value = arguments.get(key) or []
    if isinstance(value, str):
        try:
            value = json.loads(value)
        except json.JSONDecodeError:
            raise ValueError(f"'{key}' must be a list, got the text {value[:80]!r}") from None
    if not isinstance(value, list):
        raise ValueError(f"'{key}' must be a list")
    return value


def _match(series: pd.Series, op: str, value: str) -> pd.Series:
    text = series.astype(str).str.strip()
    if op == "equals":
        return text.str.lower() == value.strip().lower()
    if op == "contains":
        return text.str.lower().str.contains(value.strip().lower(), regex=False)
    numbers = pd.to_numeric(text.str.replace(",", ""), errors="coerce")
    target = float(value.replace(",", ""))
    return {"gt": numbers > target, "gte": numbers >= target, "lt": numbers < target, "lte": numbers <= target}[op]

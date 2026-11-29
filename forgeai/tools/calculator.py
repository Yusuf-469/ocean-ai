"""Arithmetic without eval().

The expression is parsed into a Python syntax tree and only number literals,
+ - * / // % ** and unary minus are walked. Anything else (names, calls,
attribute access) is rejected before it can run.
"""

import ast
import operator

OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}
MAX_EXPONENT = 100
MAX_LENGTH = 200


def calculate(expression: str) -> float:
    expression = expression.replace(",", "").replace("×", "*").replace("x", "*").strip()
    if len(expression) > MAX_LENGTH:
        raise ValueError("expression is too long")
    tree = ast.parse(expression, mode="eval")
    return _walk(tree.body)


def _walk(node: ast.AST) -> float:
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in OPERATORS:
        left, right = _walk(node.left), _walk(node.right)
        if isinstance(node.op, ast.Pow) and abs(right) > MAX_EXPONENT:
            raise ValueError("exponent too large")
        return OPERATORS[type(node.op)](left, right)
    if isinstance(node, ast.UnaryOp) and type(node.op) in OPERATORS:
        return OPERATORS[type(node.op)](_walk(node.operand))
    raise ValueError(f"not allowed in a calculation: {type(node).__name__}")


def format_number(value: float) -> str:
    """12.0 -> '12', 1234.5 -> '1234.5', 2/3 -> '0.67'."""
    if float(value).is_integer():
        return str(int(value))
    return f"{value:.2f}".rstrip("0").rstrip(".")


def run(arguments: dict, context: dict) -> dict:
    value = calculate(str(arguments["expression"]))
    return {"expression": arguments["expression"], "result": format_number(value)}

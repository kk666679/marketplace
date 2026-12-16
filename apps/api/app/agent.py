import json

from openai import AsyncOpenAI, OpenAIError
from sqlmodel import Session

from .tools import (
    TOOL_SCHEMAS,
    add_to_cart,
    create_checkout,
    create_order,
    get_cart,
    get_order_status,
    remove_from_cart,
    search_products,
)

client: AsyncOpenAI | None = None


def _get_client() -> AsyncOpenAI:
    global client
    if client is None:
        try:
            client = AsyncOpenAI()
        except OpenAIError as exc:
            raise RuntimeError("OPENAI_API_KEY is required for the marketplace assistant.") from exc
    return client

SYSTEM = """You are a marketplace assistant.
Rules:
- NEVER invent prices, stock, shipping or order status. ALWAYS use tools.
- Use search_products for product discovery and when the user asks to browse.
- Always confirm the cart total before creating an order.
- After create_order, call create_checkout for the returned parent order and share the URL.
- If the user is not authenticated, ask them to log in.
- Keep replies concise."""


def _dispatch(session, user_id, name, args):
    if name == "search_products":
        return search_products(session, **args)
    if name == "add_to_cart":
        return add_to_cart(session, user_id, **args)
    if name == "remove_from_cart":
        return remove_from_cart(session, user_id, **args)
    if name == "get_cart":
        return get_cart(session, user_id)
    if name == "create_order":
        return create_order(session, user_id)
    if name == "create_checkout":
        return create_checkout(session, user_id, **args)
    if name == "get_order_status":
        return get_order_status(session, user_id, **args)
    return {"error": f"unknown tool {name}"}


async def stream_agent(session: Session, user_id: str | None, messages: list[dict]):
    ctx = SYSTEM + (f"\nAuthenticated user_id: {user_id}" if user_id else "\nUser is NOT authenticated.")
    msgs = [{"role": "system", "content": ctx}, *messages]
    openai_client = _get_client()
    while True:
        stream = await openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=msgs,
            tools=TOOL_SCHEMAS,
            stream=True,
        )
        tool_calls, text = [], ""
        async for chunk in stream:
            d = chunk.choices[0].delta
            if d.content:
                text += d.content
                yield {"type": "text-delta", "delta": d.content}
            if d.tool_calls:
                for tc in d.tool_calls:
                    while len(tool_calls) <= tc.index:
                        tool_calls.append({"id": "", "name": "", "arguments": ""})
                    if tc.id:
                        tool_calls[tc.index]["id"] = tc.id
                    if tc.function:
                        if tc.function.name:
                            tool_calls[tc.index]["name"] = tc.function.name
                        if tc.function.arguments:
                            tool_calls[tc.index]["arguments"] += tc.function.arguments
        if not tool_calls:
            break
        msgs.append(
            {
                "role": "assistant",
                "content": text or None,
                "tool_calls": [
                    {"id": tc["id"], "type": "function", "function": {"name": tc["name"], "arguments": tc["arguments"]}}
                    for tc in tool_calls
                ],
            }
        )
        for tc in tool_calls:
            try:
                args = json.loads(tc["arguments"] or "{}")
            except Exception:
                args = {}
            yield {
                "type": "tool-call-start",
                "toolCallId": tc["id"],
                "toolName": tc["name"],
            }
            if not user_id and tc["name"] not in ("search_products",):
                result = {"error": "user must be authenticated for this action"}
            else:
                result = _dispatch(session, user_id, tc["name"], args)
            yield {
                "type": "tool-output-available",
                "toolCallId": tc["id"],
                "toolName": tc["name"],
                "input": args,
                "output": result,
            }
            msgs.append({"role": "tool", "tool_call_id": tc["id"], "content": json.dumps(result)})

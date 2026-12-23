"""``set_value`` replaces the value of a keyed component from Python."""

from __future__ import annotations

import datetime as dt
import importlib
import sys
from typing import Any

import pytest
import streamlit as st

from st_mui import _compat
from st_mui._set_value import set_value, with_set_value


@pytest.fixture
def state(monkeypatch):
    values: dict[str, Any] = {}
    monkeypatch.setattr(st, "session_state", values)
    return values


@pytest.fixture
def load(monkeypatch, state):
    loaded = []

    def _load(widget: str):
        calls: list[dict[str, Any]] = []

        def register(_name: str, **_kwargs: Any):
            def render(**kwargs: Any):
                calls.append(kwargs)
                key = kwargs.get("key")
                if key is None:
                    return kwargs["default"]
                return state.setdefault(key, dict(kwargs["default"]))

            return with_set_value(render)

        monkeypatch.setattr(_compat, "component", register)
        name = f"st_mui.{widget}"
        sys.modules.pop(name, None)
        loaded.append(name)
        return getattr(importlib.import_module(name), widget), calls

    yield _load
    for name in loaded:
        sys.modules.pop(name, None)


@pytest.mark.parametrize(
    ("widget", "kwargs", "value", "expected", "sent"),
    [
        ("slider", {"value": 10}, 20, 20, {"selectedValue": 20}),
        ("slider", {"value": (1, 2)}, (3, 4), (3, 4), {"selectedValue": [3, 4]}),
        ("rating", {"value": 1}, 3, 3, {"selectedValue": 3}),
        ("rating", {"value": 1}, None, None, {"selectedValue": None}),
        (
            "autocomplete",
            {"options": ["a", "b"], "value": "a"},
            "b",
            "b",
            {"selectedValue": "b"},
        ),
        (
            "date_picker",
            {"value": dt.date(2026, 1, 5)},
            dt.date(2026, 3, 9),
            dt.date(2026, 3, 9),
            {"value": "2026-03-09"},
        ),
        (
            "time_picker",
            {"value": dt.time(9, 30)},
            dt.time(14, 45),
            dt.time(14, 45),
            {"value": "14:45:00"},
        ),
        (
            "date_time_picker",
            {"value": dt.datetime(2026, 1, 5, 9, 30)},
            dt.datetime(2026, 3, 9, 14, 45),
            dt.datetime(2026, 3, 9, 14, 45),
            {"value": "2026-03-09T14:45:00"},
        ),
        (
            "date_range_picker",
            {"value": (dt.date(2026, 1, 5), dt.date(2026, 1, 9))},
            (dt.date(2026, 3, 9), dt.date(2026, 3, 12)),
            (dt.date(2026, 3, 9), dt.date(2026, 3, 12)),
            {"startValue": "2026-03-09", "endValue": "2026-03-12"},
        ),
    ],
)
def test_replaces_what_the_user_selected(
    state, load, widget, kwargs, value, expected, sent
):
    render, calls = load(widget)
    first = render(key="c", **kwargs)
    set_value("c", value)
    assert render(key="c", **kwargs) == expected != first
    assert calls[-1]["data"]["setValue"]["data"] == sent
    # What value= gives stays as it is, so the browser can tell the two apart.
    assert {name: calls[-1]["data"][name] for name in sent} == {
        name: calls[0]["data"][name] for name in sent
    }


def test_each_call_is_a_new_request_and_a_rerun_is_not(state, load):
    render, calls = load("slider")
    render(key="c", value=10)
    ids = []
    for _ in range(2):
        set_value("c", 20)
        for _ in range(2):
            render(key="c", value=10)
            ids.append(calls[-1]["data"]["setValue"]["id"])
    assert ids[0] == ids[1] != ids[2] == ids[3]


def test_other_components_are_left_alone(state, load):
    render, calls = load("slider")
    set_value("other", 20)
    render(key="c", value=10)
    render(value=10)
    assert all("setValue" not in call["data"] for call in calls)


def test_a_refused_value_changes_nothing_and_is_refused_once(state, load):
    render, calls = load("slider")
    first = render(key="c", value=10)
    set_value("c", (20, 30))
    with pytest.raises((TypeError, ValueError)):
        render(key="c", value=10)
    assert render(key="c", value=10) == first
    assert "setValue" not in calls[-1]["data"]


def test_a_component_without_its_state_starts_over(state, load):
    render, calls = load("slider")
    set_value("c", 20)
    render(key="c", value=10)
    del state["c"]
    render(key="c", value=10)
    assert "setValue" not in calls[-1]["data"]


def test_the_app_can_change_its_list_afterwards(state, load):
    render, _ = load("autocomplete")
    value = ["b"]
    set_value("c", value)
    value.append("a")
    assert render(key="c", options=["a", "b"], multiple=True) == ["b"]


def test_components_without_a_value_say_so(state, load):
    render, _ = load("tree_view")
    set_value("c", "a")
    with pytest.raises(ValueError, match="does not support"):
        render(items=[{"id": "a", "label": "a"}], key="c")


@pytest.mark.parametrize("key", [None, True, 1.5])
def test_needs_a_key(state, key):
    with pytest.raises(TypeError, match="key"):
        set_value(key, 1)

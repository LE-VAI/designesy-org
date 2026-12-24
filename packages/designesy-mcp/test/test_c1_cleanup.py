"""C1 follow-up cleanups: MCP descriptors and contract forwarding for the six
engine tools, plus the no-grade-without-a-contract wording.

designesy_drift_score, designesy_readiness_score, designesy_guardrails,
designesy_monitor_score and designesy_compare accept an optional `contract`
argument and forward it only when given; designesy_report takes no contract
(the report route accepts only a URL). Every descriptor states the rule.
"""
from __future__ import annotations

import sys
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

import designesy_mcp_server as mcp  # noqa: E402

TOOLS = [
    "designesy_drift_score",
    "designesy_readiness_score",
    "designesy_guardrails",
    "designesy_monitor_score",
    "designesy_compare",
    "designesy_report",
]
CONTRACT_TOOLS = [n for n in TOOLS if n != "designesy_report"]
CONTRACT = {"content": "---\nname: Acme\n---\n## Colors\n- primary: #0055ff\n", "format": "auto"}


def _capture(impl, *args, **kwargs):
    bodies: list[tuple[str, dict]] = []

    def fake_post(endpoint, body):
        bodies.append((endpoint, body))
        return {"ok": True}

    with patch.object(mcp, "_post_api", fake_post):
        result = impl(*args, **kwargs)
    return result, bodies


class TestDescriptors:
    def test_every_descriptor_states_the_no_grade_rule(self):
        for name in TOOLS:
            desc = mcp.TOOL_MAP[name]["description"]
            assert "No grade without a contract" in desc, name
            assert "no-contract" in desc, name
            assert "no_contract" in desc, name

    def test_contract_is_declared_only_where_the_route_accepts_it(self):
        for name in TOOLS:
            props = mcp.TOOL_MAP[name]["inputSchema"]["properties"]
            if name == "designesy_report":
                assert "contract" not in props, name
            else:
                assert "contract" in props, name
                cp = props["contract"]["properties"]
                assert set(cp) == {"content", "url", "format", "tokenMap"}, name

    def test_report_description_says_it_takes_no_contract(self):
        desc = mcp.TOOL_MAP["designesy_report"]["description"]
        assert "This tool takes no contract field" in desc
        assert "noContract true" in desc


class TestContractForwarding:
    def test_drift_forwards_contract_only_when_given(self):
        _, with_c = _capture(mcp._drift_score_impl, url="https://x.example/", contract=CONTRACT)
        assert with_c == [("drift", {"url": "https://x.example/", "contract": CONTRACT})]
        _, without = _capture(mcp._drift_score_impl, url="https://x.example/")
        assert without == [("drift", {"url": "https://x.example/"})]

    def test_readiness_forwards_contract_only_when_given(self):
        _, with_c = _capture(mcp._readiness_score_impl, url="https://x.example/", contract=CONTRACT)
        assert with_c == [("readiness", {"url": "https://x.example/", "contract": CONTRACT})]
        _, without = _capture(mcp._readiness_score_impl, url="https://x.example/")
        assert without == [("readiness", {"url": "https://x.example/"})]

    def test_guardrails_forwards_contract_with_parts(self):
        _, with_c = _capture(mcp._guardrails_impl, url="https://x.example/", parts=["tokens"], contract=CONTRACT)
        assert with_c[0][0] == "guardrails"
        assert with_c[0][1] == {"url": "https://x.example/", "contract": CONTRACT}
        _, without = _capture(mcp._guardrails_impl, url="https://x.example/")
        assert without == [("guardrails", {"url": "https://x.example/"})]

    def test_monitor_forwards_contract_and_history(self):
        _, with_c = _capture(mcp._monitor_score_impl, url="https://x.example/", history=[], contract=CONTRACT)
        assert with_c == [("monitor", {"url": "https://x.example/", "history": [], "contract": CONTRACT})]
        _, without = _capture(mcp._monitor_score_impl, url="https://x.example/", history=[])
        assert without == [("monitor", {"url": "https://x.example/", "history": []})]

    def test_compare_forwards_contract_only_when_given(self):
        _, with_c = _capture(mcp._compare_impl, "https://a.example/", "https://b.example/", contract=CONTRACT)
        assert with_c == [("compare", {"urlA": "https://a.example/", "urlB": "https://b.example/", "contract": CONTRACT})]
        _, without = _capture(mcp._compare_impl, "https://a.example/", "https://b.example/")
        assert without == [("compare", {"urlA": "https://a.example/", "urlB": "https://b.example/"})]

    def test_invalid_contract_shape_is_an_error_and_posts_nothing(self):
        for impl, args in (
            (mcp._drift_score_impl, ()),
            (mcp._readiness_score_impl, ()),
            (mcp._guardrails_impl, ()),
            (mcp._monitor_score_impl, ()),
            (mcp._compare_impl, ("https://a.example/", "https://b.example/")),
        ):
            for bad in (
                {"content": "x", "url": "https://c.example/DESIGN.md"},
                {"content": 3},
                {},
                {"content": "x", "format": "yaml"},
                "not an object",
            ):
                result, bodies = _capture(impl, *args, contract=bad)
                assert result["success"] is False, (impl.__name__, bad)
                assert "contract" in result["error"].lower(), (impl.__name__, bad)
                assert bodies == [], (impl.__name__, bad)

    def test_dispatch_passes_contract_to_the_five_contract_tools(self):
        captured: list[tuple[str, dict]] = []

        def fake_post(endpoint, body):
            captured.append((endpoint, body))
            return {"ok": True}

        with patch.object(mcp, "_post_api", fake_post):
            mcp._dispatch("designesy_drift_score", {"url": "https://x.example/", "contract": CONTRACT})
            mcp._dispatch("designesy_readiness_score", {"url": "https://x.example/", "contract": CONTRACT})
            mcp._dispatch("designesy_guardrails", {"url": "https://x.example/", "contract": CONTRACT})
            mcp._dispatch("designesy_monitor_score", {"url": "https://x.example/", "history": [], "contract": CONTRACT})
            mcp._dispatch("designesy_compare", {"urlA": "https://a.example/", "urlB": "https://b.example/", "contract": CONTRACT})
        assert [e for e, _ in captured] == ["drift", "readiness", "guardrails", "monitor", "compare"]
        for _, body in captured:
            assert body["contract"] == CONTRACT

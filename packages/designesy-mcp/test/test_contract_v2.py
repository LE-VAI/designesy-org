"""designesy-mcp 1.15.0 — contract input, no-grade/no-contract reshape, offline rule.

designesy_score gains a `contract` argument (a DESIGN.md or DTCG file with
content or url). The hosted /api/score answer is passed through the same
reshape: a contract run carries fidelity, baseline and receipt; a no-contract
run carries the baseline findings with score and grade null. The offline
engine never grades without a contract and contract mode needs the live engine.
"""
from __future__ import annotations

import json
import sys
import urllib.error
from pathlib import Path
from unittest.mock import MagicMock, patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

import designesy_mcp_server as mcp  # noqa: E402

CONTRACT = {"content": "---\nname: Acme\n---\n## Colors\n- primary: #0055ff\n- ink: #111111\n", "format": "auto"}


def _reply(payload: dict) -> MagicMock:
    resp = MagicMock()
    resp.read.return_value = json.dumps(payload).encode("utf-8")
    cm = MagicMock()
    cm.__enter__.return_value = resp
    cm.__exit__.return_value = False
    return cm


class _Engine:
    def __init__(self, payloads: dict[str, dict], error: Exception | None = None):
        self.payloads = payloads
        self.error = error
        self.requests: list = []

    def __call__(self, req, timeout=None, context=None):
        self.requests.append(req)
        if self.error is not None:
            raise self.error
        return _reply(self.payloads["designesy"])

    @property
    def bodies(self) -> list[dict]:
        return [json.loads(r.data.decode("utf-8")) for r in self.requests]


OWN_CONTRACT = {
    "ok": True,
    "mode": "own-contract",
    "scope": "own-contract",
    "contractVersion": "v0.4.10",
    "engineVersion": "2.0.0",
    "score": 76.6,
    "grade": "C",
    "fidelity": {"score": 76.6, "grade": "C", "total": 14, "pass": 9, "warn": 2, "fail": 1, "skip": 2, "manual": 0},
    "baseline": {"score": 87, "grade": "B", "total": 18, "pass": 12, "warn": 3, "fail": 1, "skip": 1, "manual": 1},
    "coverage": {"declared": 6, "located": 5, "ratio": 0.833},
    "ownContract": {"name": "Acme", "format": "design.md", "digest": "a" * 64},
    "pass": 21,
    "fail": 2,
    "warn": 5,
    "skip": 3,
    "manual": 1,
    "total": 32,
    "checks": [
        {"id": "f01", "item": "Colors come from the contract palette", "category": "color", "status": "PASS", "detail": "ok", "layer": "fidelity"},
        {"id": "v11", "item": "No transition: all in the stylesheet", "category": "motion", "status": "WARN", "detail": "x", "layer": "baseline", "remediation": "fix it"},
    ],
    "receipt": {"scope": "own-contract", "digest": "b" * 64, "own_contract": {"digest": "a" * 64}},
}

NO_CONTRACT = {
    "ok": True,
    "mode": "no-contract",
    "scope": "no-contract",
    "contractVersion": "v0.4.10",
    "engineVersion": "2.0.0",
    "score": None,
    "grade": None,
    "nullReason": {"code": "no_contract", "detail": "No contract."},
    "checks": [{"id": "v03", "item": "Interactive elements show focus-visible rings", "category": "interaction", "status": "PASS", "detail": "ok", "layer": "baseline"}],
    "pass": 1, "fail": 0, "warn": 0, "skip": 0, "manual": 0, "total": 18, "scored": 1,
    "receipt": {"scope": "no-contract", "digest": "c" * 64},
    "designMd": {"found": False, "detail": "No DESIGN.md is served."},
}


class TestContractArgument:
    def test_contract_is_sent_only_when_given(self):
        engine = _Engine({"designesy": OWN_CONTRACT})
        with patch.object(mcp.urllib.request, "urlopen", engine):
            mcp._score_impl(url="https://example.com/", contract=CONTRACT)
        assert engine.bodies == [{"url": "https://example.com/", "format": "designesy", "contract": CONTRACT}]

    def test_contract_is_sent_with_other_formats_only_when_given(self):
        engine = _Engine({"designesy": OWN_CONTRACT})
        with patch.object(mcp.urllib.request, "urlopen", engine):
            mcp._score_impl(url="https://example.com/", format="review", contract=CONTRACT)
        assert engine.bodies == [{"url": "https://example.com/", "format": "review", "contract": CONTRACT}]

    def test_invalid_contract_shape_is_an_error_and_sends_nothing(self):
        for bad in (
            {"content": "x", "url": "https://example.com/DESIGN.md"},
            {"content": 3},
            {},
            {"content": "x", "format": "yaml"},
            {"content": "x", "tokenMap": {"colors.primary": 3}},
            "not an object",
        ):
            engine = _Engine({"designesy": OWN_CONTRACT})
            with patch.object(mcp.urllib.request, "urlopen", engine):
                result = mcp._score_impl(url="https://example.com/", contract=bad)
            assert result["success"] is False, bad
            assert "contract" in result["error"].lower(), bad
            assert engine.requests == [], bad

    def test_url_only_request_still_sends_no_contract(self):
        engine = _Engine({"designesy": NO_CONTRACT})
        with patch.object(mcp.urllib.request, "urlopen", engine):
            mcp._score_impl(url="https://example.com/")
        assert engine.bodies == [{"url": "https://example.com/", "format": "designesy"}]

    def test_schema_declares_the_contract_object(self):
        props = mcp.TOOL_MAP["designesy_score"]["inputSchema"]["properties"]
        assert props["contract"]["type"] == "object"
        assert set(props["contract"]["properties"]) == {"content", "url", "format", "tokenMap"}
        assert props["contract"]["properties"]["format"]["enum"] == ["auto", "design.md", "dtcg"]


class TestOwnContractReshape:
    def test_own_contract_answer_keeps_fidelity_baseline_and_receipt(self):
        engine = _Engine({"designesy": OWN_CONTRACT})
        with patch.object(mcp.urllib.request, "urlopen", engine):
            r = mcp._score_impl(url="https://example.com/", contract=CONTRACT)
        assert r["mode"] == "own-contract"
        assert r["summary"]["score"] == 0.766
        assert r["summary"]["score_percent"] == 76.6
        assert r["summary"]["grade"] == "C"
        assert r["fidelity"] == OWN_CONTRACT["fidelity"]
        assert r["baseline"] == OWN_CONTRACT["baseline"]
        assert r["receipt"] == OWN_CONTRACT["receipt"]
        assert r["own_contract"]["format"] == "design.md"
        assert r["checks"][1]["layer"] == "baseline"
        assert r["checks"][1]["remediation"] == "fix it"
        assert "no_contract" not in r["note"]
        assert "Score 76.6% (C)." in r["note"]

    def test_no_contract_answer_has_null_score_and_grade(self):
        engine = _Engine({"designesy": NO_CONTRACT})
        with patch.object(mcp.urllib.request, "urlopen", engine):
            r = mcp._score_impl(url="https://example.com/")
        assert r["mode"] == "no-contract"
        assert r["summary"]["score"] is None
        assert r["summary"]["score_percent"] is None
        assert r["summary"]["grade"] is None
        assert r["null_reason"] == NO_CONTRACT["nullReason"]
        assert r["checks"][0]["layer"] == "baseline"
        assert "No contract, no grade" in r["note"]
        assert "score and grade are null" in r["note"]

    def test_contract_run_offline_returns_an_error_and_never_scores_locally(self):
        engine = _Engine({"designesy": OWN_CONTRACT}, error=urllib.error.URLError("network unreachable"))
        with patch.object(mcp.urllib.request, "urlopen", engine), \
                patch.object(mcp, "_score_local_impl") as local:
            r = mcp._score_impl(url="https://example.com/", contract=CONTRACT)
        local.assert_not_called()
        assert r["success"] is False
        assert "Contract mode needs the live scoring engine" in r["error"]
        assert "nothing was scored locally" in r["error"]

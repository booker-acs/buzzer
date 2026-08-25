"use client";

import { useEffect, useRef, useState } from "react";
import BrandMark from "../components/BrandMark";

const POLL_MS = 600;

export default function TeacherPage() {
  const [state, setState] = useState({ students: [], locked: true, winner: null });
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [grading, setGrading] = useState(false);
  const [adjustBusyId, setAdjustBusyId] = useState(null);
  const [adjustInputs, setAdjustInputs] = useState({});
  const pollTimer = useRef(null);

  useEffect(() => {
    async function poll() {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        const data = await res.json();
        setState(data);
      } catch {
        // ignore transient network errors, next poll will retry
      }
    }
    poll();
    pollTimer.current = setInterval(poll, POLL_MS);
    return () => clearInterval(pollTimer.current);
  }, []);

  async function setLocked(locked) {
    setBusy(true);
    try {
      const res = await fetch("/api/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locked }),
      });
      const data = await res.json();
      setState((prev) => ({
        ...prev,
        locked: data.locked,
        winner: locked ? prev.winner : null,
      }));
    } finally {
      setBusy(false);
    }
  }

  async function handleClear() {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    setBusy(true);
    try {
      await fetch("/api/clear", { method: "POST" });
      setState({ students: [], locked: true, winner: null });
    } finally {
      setBusy(false);
      setConfirmingClear(false);
    }
  }

  function applyScoreLocally(id, score, clearWinner) {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, score } : s)),
      winner: clearWinner ? null : prev.winner,
    }));
  }

  async function sendScoreDelta(id, delta, resolveWinner = false) {
    const res = await fetch("/api/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, delta, resolveWinner }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data) {
      applyScoreLocally(id, data.score, resolveWinner);
    }
    return res.ok;
  }

  async function handleGrade(delta) {
    if (!state.winner || grading) return;
    setGrading(true);
    try {
      await sendScoreDelta(state.winner.id, delta, true);
    } finally {
      setGrading(false);
    }
  }

  async function handleBonus(id) {
    setAdjustBusyId(id);
    try {
      await sendScoreDelta(id, 5, false);
    } finally {
      setAdjustBusyId(null);
    }
  }

  async function handleManualAdjust(id) {
    const raw = adjustInputs[id];
    const delta = parseInt(raw, 10);
    if (!raw || Number.isNaN(delta) || delta === 0) return;
    setAdjustBusyId(id);
    try {
      const ok = await sendScoreDelta(id, delta, false);
      if (ok) {
        setAdjustInputs((prev) => ({ ...prev, [id]: "" }));
      }
    } finally {
      setAdjustBusyId(null);
    }
  }
  const spotlightClass = state.winner
    ? "spotlight has-winner"
    : state.locked
    ? "spotlight locked"
    : "spotlight unlocked";

  return (
    <div className="page">
      <div className="teacher-page">
        <div className="teacher-header">
          <BrandMark align="left" />
          <div className="count-pill">
            <strong>{state.students.length}</strong> student
            {state.students.length === 1 ? "" : "s"} logged in
          </div>
        </div>

        <div className={spotlightClass}>
          {state.winner ? (
            <>
              <p className="state-label">First to buzz</p>
              <p className="winner-name">{state.winner.name}</p>
              <div className="grade-row">
                <button
                  className="control-button primary-unlock"
                  onClick={() => handleGrade(10)}
                  disabled={grading}
                >
                  Correct (+10)
                </button>
                <button
                  className="control-button primary-lock"
                  onClick={() => handleGrade(0)}
                  disabled={grading}
                >
                  Wrong (+0)
                </button>
              </div>
            </>
          ) : (
            <>
              <p className={`state-label ${state.locked ? "locked" : "unlocked"}`}>
                {state.locked ? "Locked" : "Unlocked"}
              </p>
              <p className="waiting-text">
                {state.locked ? "Buzzers are off" : "Waiting for a buzz…"}
              </p>
            </>
          )}
        </div>

        <div className="controls-row">
          <button
            className="control-button primary-unlock"
            onClick={() => setLocked(false)}
            disabled={busy || (!state.locked && !state.winner)}
          >
            Unlock buzzers
          </button>
          <button
            className="control-button primary-lock"
            onClick={() => setLocked(true)}
            disabled={busy || (state.locked && !state.winner)}
          >
            Lock buzzers
          </button>
        </div>

        <div className="controls-row">
          <button className="control-button danger" onClick={handleClear} disabled={busy}>
            {confirmingClear ? "Click again to confirm — clears all names" : "Clear all names"}
          </button>
        </div>
        {confirmingClear && (
          <div className="confirm-bar">
            <span>This removes every student from the session.</span>
            <button className="link-button" onClick={() => setConfirmingClear(false)}>
              Cancel
            </button>
          </div>
        )}

        <div className="roster-section">
          <div className="roster-heading">
            <h2>Logged in</h2>
          </div>
          {state.students.length === 0 ? (
            <div className="empty-roster">
              No students yet — share your join link to get started.
            </div>
          ) : (
            <div className="roster-list">
              {state.students.map((s) => (
                <div
                  key={s.id}
                  className={`roster-row ${state.winner?.id === s.id ? "is-winner" : ""}`}
                >
                  <span className="roster-name">{s.name}</span>
                  <span className="roster-score">{s.score ?? 0} pts</span>
                  <button
                    className="mini-button"
                    onClick={() => handleBonus(s.id)}
                    disabled={adjustBusyId === s.id}
                  >
                    +5 Bonus
                  </button>
                  <div className="adjust-form">
                    <input
                      className="adjust-input"
                      type="number"
                      placeholder="±pts"
                      value={adjustInputs[s.id] ?? ""}
                      onChange={(e) =>
                        setAdjustInputs((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleManualAdjust(s.id);
                      }}
                    />
                    <button
                      className="mini-button"
                      onClick={() => handleManualAdjust(s.id)}
                      disabled={adjustBusyId === s.id}
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="school-credit">
        <img src="/atlantis-logo.png" alt="Atlantis Charter School" />
        <span>Atlantis Charter School</span>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import BrandMark from "../components/BrandMark";

const POLL_MS = 600;

export default function TeacherPage() {
  const [state, setState] = useState({ students: [], locked: true, winner: null });
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [busy, setBusy] = useState(false);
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
            <div className="roster-grid">
              {state.students.map((s) => (
                <span
                  key={s.id}
                  className={`name-tag ${state.winner?.id === s.id ? "is-winner" : ""}`}
                >
                  {s.name}
                </span>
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

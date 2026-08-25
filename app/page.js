"use client";

import { useEffect, useRef, useState } from "react";
import BulbRing from "./components/BulbRing";
import BrandMark from "./components/BrandMark";

const ID_KEY = "buzzer_id";
const NAME_KEY = "buzzer_name";
const POLL_MS = 700;

export default function StudentPage() {
  const [phase, setPhase] = useState("loading"); // loading | join | active
  const [nameInput, setNameInput] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);

  const [id, setId] = useState(null);
  const [name, setName] = useState("");
  const [state, setState] = useState({ students: [], locked: true, winner: null });
  const [pressing, setPressing] = useState(false);

  const pollTimer = useRef(null);

  // On first load, check for a saved session and rejoin silently.
  useEffect(() => {
    const savedId = localStorage.getItem(ID_KEY);
    const savedName = localStorage.getItem(NAME_KEY);

    if (savedId && savedName) {
      rejoin(savedId, savedName);
    } else {
      setPhase("join");
    }
  }, []);

  async function rejoin(savedId, savedName) {
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: savedId, name: savedName }),
      });
      const data = await res.json();
      setId(data.id);
      setName(data.name);
      setPhase("active");
    } catch {
      // If the server is briefly unreachable, still show the buzzer screen
      // using the locally saved identity — polling will recover.
      setId(savedId);
      setName(savedName);
      setPhase("active");
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setJoinError("Type your name to join.");
      return;
    }
    setJoining(true);
    setJoinError("");
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || `Server error (${res.status}). Check the Redis setup.`);
      }
      localStorage.setItem(ID_KEY, data.id);
      localStorage.setItem(NAME_KEY, data.name);
      setId(data.id);
      setName(data.name);
      setPhase("active");
    } catch (err) {
      setJoinError(err.message || "Could not join. Try again.");
    } finally {
      setJoining(false);
    }
  }

  // Poll shared state once active, and silently re-join if the teacher
  // cleared the roster while this student was still connected.
  useEffect(() => {
    if (phase !== "active" || !id) return;

    async function poll() {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        const data = await res.json();
        setState(data);

        const stillPresent = data.students.some((s) => s.id === id);
        if (!stillPresent) {
          fetch("/api/join", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, name }),
          }).catch(() => {});
        }
      } catch {
        // ignore transient network errors, next poll will retry
      }
    }

    poll();
    pollTimer.current = setInterval(poll, POLL_MS);
    return () => clearInterval(pollTimer.current);
  }, [phase, id, name]);

  async function handleBuzz() {
    if (pressing || state.locked || state.winner) return;
    setPressing(true);
    try {
      const res = await fetch("/api/buzz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (res.ok) {
        setState((prev) => ({ ...prev, winner: data.winner, locked: true }));
      } else if (data.winner) {
        setState((prev) => ({ ...prev, winner: data.winner, locked: true }));
      }
    } catch {
      // ignore — next poll reconciles state
    } finally {
      setPressing(false);
    }
  }

  if (phase === "loading") {
    return <div className="page" />;
  }

  if (phase === "join") {
    return (
      <div className="page">
        <div className="join-card">
          <BrandMark />
          <h1>What&apos;s your name?</h1>
          <p className="sub">Your teacher will see this on the dashboard.</p>
          <form className="join-form" onSubmit={handleJoin}>
            <input
              className="name-input"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Type your name"
              maxLength={30}
              autoFocus
            />
            <p className="form-error">{joinError}</p>
            <button className="gold-button" type="submit" disabled={joining}>
              {joining ? "Joining…" : "Join session"}
            </button>
          </form>
        </div>
        <div className="school-credit">
          <img src="/atlantis-logo.png" alt="Atlantis Charter School" />
          <span>Atlantis Charter School</span>
        </div>
      </div>
    );
  }

  const isWinnerMine = state.winner?.id === id;
  const unlocked = !state.locked && !state.winner;
  const myScore = state.students.find((s) => s.id === id)?.score ?? 0;

  let statusText = "Buzzers are locked";
  let statusClass = "is-locked";
  if (state.winner) {
    statusText = isWinnerMine ? "You buzzed in first!" : `${state.winner.name} buzzed in first!`;
    statusClass = "is-winner";
  } else if (!state.locked) {
    statusText = "Buzz now!";
    statusClass = "is-unlocked";
  }

  return (
    <div className="page">
      <BrandMark />
      <div className="buzzer-screen">
        <p className="hello-name">
          Signed in as <strong>{name}</strong>
        </p>
        <div className="my-score">
          <span className="my-score-value">{myScore}</span>
          <span className="my-score-label">points</span>
        </div>
        <p className={`status-line ${statusClass}`}>{statusText}</p>

        <div className="buzzer-ring">
          <BulbRing lit={unlocked} won={isWinnerMine} />
          <button
            className={`buzzer-button ${unlocked ? "unlocked" : ""} ${
              isWinnerMine ? "winner-mine" : ""
            }`}
            onClick={handleBuzz}
            disabled={state.locked || !!state.winner || pressing}
          >
            {isWinnerMine ? "You win!" : "BUZZ"}
          </button>
        </div>

        {state.winner && !isWinnerMine && (
          <div className="winner-banner">
            <p className="label">First to buzz</p>
            <p className="name">{state.winner.name}</p>
          </div>
        )}
      </div>
      <div className="school-credit">
        <img src="/atlantis-logo.png" alt="Atlantis Charter School" />
        <span>Atlantis Charter School</span>
      </div>
    </div>
  );
}

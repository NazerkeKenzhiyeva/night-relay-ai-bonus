import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { catchWindow, flightPosition, perfectWindow, rhythms, windows } from "./rhythms.js";
import { useSound } from "./useSound.js";
import "./styles.css";

const initialGame = { phase: "idle", round: 0, perfect: 0 };
const roundCount = rhythms.length;

function Street({ game, elapsed, encore, onPass }) {
  const { phase, round } = game;
  const active = phase === "flying";
  const rhythm = rhythms[round];
  let spark;
  let onBeat = false;

  if (active) {
    const from = windows[round];
    const to = windows[round + 1];
    const ratio = flightPosition(rhythm.track, elapsed);
    const x = from.x + (to.x - from.x) * ratio;
    const y = from.y + (to.y - from.y) * ratio - Math.sin(Math.PI * ratio) * 7;
    const surge = rhythm.beats?.some((beat) => elapsed >= beat && elapsed < beat + 105);
    onBeat = Math.abs(elapsed - rhythm.track.at(-1)[0]) <= catchWindow;
    spark = <span className={surge ? "spark surge" : "spark"} style={{ left: x + "%", top: y + "%" }} />;
  }

  return <div className="street" aria-hidden="true" data-state={phase} onClick={active ? onPass : undefined}>
    <div className="stars" />
    <div className="moon" />
    <div className="skyline" />
    {["a", "b", "c"].map((house) => <div key={house} className={"house house-" + house}><i className="door" /></div>)}
    <div className="road" />
    {windows.map(({ x, y, scene }, index) => {
      const next = active && round + 1 === index;
      const classes = [
        "window",
        index <= round && "lit",
        index === round && phase === "between" && "newly-lit",
        next && "next",
        next && onBeat && "on-beat",
        index === encore && "encore",
      ].filter(Boolean).join(" ");
      return <div key={scene} className={classes} style={{ "--x": x + "%", "--y": y + "%" }}>
        <span className={"scene scene-" + scene} />
      </div>;
    })}
    {spark}
  </div>;
}

function messageFor(game) {
  if (game.phase === "flying") {
    const rhythm = rhythms[game.round];
    return [rhythm.title, rhythm.hint, "Pass spark"];
  }
  if (game.phase === "retry") {
    return ["Try that pass again.", game.reason, "Retry pass"];
  }
  if (game.phase === "between") {
    return [game.precise ? "Perfect pass!" : "Nice catch!", windows[game.round].moment, "Next pass"];
  }
  if (game.phase === "complete") {
    return ["The street is awake.", game.perfect + " / " + roundCount + " perfect passes.", "Play again"];
  }
  return ["Ready to pass it?", "The first window is lit. Start to send the spark.", "Start relay"];
}

function App() {
  const [game, setGame] = useState(initialGame);
  const [elapsed, setElapsed] = useState(0);
  const [encore, setEncore] = useState(-1);
  const { enabled, play, toggle } = useSound();

  function launch(previous) {
    const startedAt = performance.now() + 180;
    setElapsed(0);
    setGame({ ...previous, phase: "flying", startedAt });
  }

  function pass() {
    const duration = rhythms[game.round].track.at(-1)[0];
    const difference = performance.now() - game.startedAt - duration;
    if (Math.abs(difference) > catchWindow) {
      setGame({
        ...game,
        phase: "retry",
        reason: difference < 0 ? "A little early. Wait for the spark to reach the window."
          : "A little late. Watch for the window to glow.",
      });
      return;
    }

    const round = game.round + 1;
    const precise = Math.abs(difference) <= perfectWindow;
    play(windows[round].note);
    setGame({ round, precise, perfect: game.perfect + Number(precise), phase: round === roundCount ? "complete" : "between" });
  }

  function interact() {
    if (game.phase === "flying") {
      pass();
    } else if (game.phase === "idle" || game.phase === "complete") {
      setEncore(-1);
      play(windows[0].note);
      launch(initialGame);
    } else {
      launch(game);
    }
  }

  function restart() {
    setGame(initialGame);
    setEncore(-1);
  }

  useEffect(() => {
    if (game.phase !== "flying") return;
    let animation;
    const limit = rhythms[game.round].track.at(-1)[0] + catchWindow;
    function tick(time) {
      const next = time - game.startedAt;
      if (next > limit) {
        setGame((current) => current === game
          ? { ...game, phase: "retry", reason: "A little late. Follow the spark all the way to the outlined window." }
          : current);
        return;
      }
      setElapsed(next);
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [game]);

  useEffect(() => {
    if (game.phase !== "between") return;
    const timer = setTimeout(() => {
      const startedAt = performance.now() + 180;
      setElapsed(0);
      setGame((current) => current === game ? { ...game, phase: "flying", startedAt } : current);
    }, 700);
    return () => clearTimeout(timer);
  }, [game]);

  useEffect(() => {
    if (game.phase !== "complete") return;
    const timers = windows.flatMap(({ note }, index) => [
      setTimeout(() => { setEncore(index); play(note); }, 420 + index * 270),
      setTimeout(() => setEncore(-1), 650 + index * 270),
    ]);
    return () => timers.forEach(clearTimeout);
  }, [game.phase, play]);

  useEffect(() => {
    function keyboard(event) {
      if (event.code !== "Space" || !(event.target instanceof Element)) return;
      if (event.target.closest(".reset, .sound")) return;
      event.preventDefault();
      if (!event.repeat) interact();
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [game, play]);

  const [title, detail, label] = messageFor(game);
  const lit = game.round + 1;

  return <main className="shell">
    <header className="masthead">
      <span className="name"><b aria-hidden="true">✦</b> Night Relay</span>
      <button className="sound" type="button" aria-pressed={enabled} onClick={() => toggle(windows[0].note)}>
        Sound {enabled ? "on" : "off"}
      </button>
    </header>

    <section className="intro" aria-labelledby="heading">
      <h1 id="heading">Pass the <em>spark.</em></h1>
      <p>Tap or press Space as the spark reaches the outlined window. Light up the street one beat at a time.</p>
    </section>

    <Street game={game} elapsed={elapsed} encore={encore} onPass={pass} />

    <div className="controls">
      <div className="status" role="status">
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
      <div className="actions">
        <button className="action" type="button" onClick={interact}>{label}</button>
        {game.phase !== "idle" && <button className="reset" type="button" onClick={restart}>Restart</button>}
      </div>
    </div>
    <div className="statusbar">
      <span>{lit} / {windows.length} windows lit</span>
      <span className="beats" aria-hidden="true">
        {windows.map(({ scene }, index) => <i key={scene} className={index < lit ? "hit" : ""} />)}
      </span>
    </div>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);

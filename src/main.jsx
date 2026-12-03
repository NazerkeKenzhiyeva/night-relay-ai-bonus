import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { band, getReception, transmissions } from "./transmissions.js";
import Spectrum from "./Spectrum.jsx";
import useReceiverAudio from "./useReceiverAudio.js";
import "./styles.css";

const saveKey = "night-relay-completed-v1";

function readCompleted() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    return transmissions.filter(({ id }) => Array.isArray(saved) && saved.includes(id)).map(({ id }) => id);
  } catch { return []; }
}

function persist(completed) {
  try { localStorage.setItem(saveKey, JSON.stringify(completed)); } catch { /* The current shift still works. */ }
}

function App() {
  const [completed, setCompleted] = useState(readCompleted);
  const [channel, setChannel] = useState(() => transmissions.find(({ id }) => !completed.includes(id)) || transmissions[0]);
  const [frequency, setFrequency] = useState(() => completed.includes(channel.id) ? channel.frequency : channel.start);
  const [failedReply, setFailedReply] = useState(null);
  const { strength, locked } = getReception(channel, frequency);
  const audio = useReceiverAudio(strength, locked);
  const solved = completed.includes(channel.id);
  const allSolved = completed.length === transmissions.length;

  function openChannel(next) {
    if (next.id === channel.id) return;
    setChannel(next);
    setFrequency(completed.includes(next.id) ? next.frequency : next.start);
    setFailedReply(null);
  }

  function tune(delta) {
    setFrequency((previous) => Math.max(band.min, Math.min(band.max, Math.round((previous + delta) * 10) / 10)));
  }

  function dispatch(index) {
    if (!locked || solved) return;
    if (index !== channel.correct) { setFailedReply(index); return; }
    const next = [...completed, channel.id];
    setCompleted(next);
    persist(next);
    setFailedReply(null);
  }

  function restart() {
    setCompleted([]);
    persist([]);
    setChannel(transmissions[0]);
    setFrequency(transmissions[0].start);
    setFailedReply(null);
  }

  return <div className="shell">
    <header className="masthead">
      <a href="./" className="wordmark"><span className="station-mark" aria-hidden="true" /> <span>Tomorrow Radio</span></a>
      <div className="header-actions">
        <p className="counter"><span className="lamp" aria-hidden="true" /> {completed.length} / {transmissions.length} delivered</p>
        <button type="button" className="sound" aria-pressed={audio.enabled} onClick={audio.toggle}>Sound {audio.enabled ? "on" : "off"}</button>
      </div>
    </header>

    <main>
      <section className="intro">
        <div>
          <h1>Night <em>Relay</em><span>.</span></h1>
          <p>Four messages from tomorrow need a reply before sunrise.</p>
        </div>
        <p className="instructions">Sweep the dial for a strong signal. Read the transmission, then send the reply that fits its clues.</p>
      </section>

      <nav className="channels" aria-label="Incoming transmissions">
        {transmissions.map((item) => <button key={item.id} type="button" aria-pressed={channel.id === item.id}
          className={channel.id === item.id ? "channel active" : "channel"} onClick={() => openChannel(item)}>
          <span className="channel-time">{item.time}</span><span>{item.title}</span>
          {completed.includes(item.id) && <span className="delivered" aria-label="Delivered">✓</span>}
        </button>)}
      </nav>

      <div className="console">
        <section className="receiver" aria-labelledby="receiver-title">
          <div className="module-title"><h2 id="receiver-title">Receiver</h2><span>FM · 88–108 MHz</span></div>
          <div className={locked ? "display locked" : "display"}>
            <div className="readout">
              <div className="frequency">{frequency.toFixed(1)} <span>MHz</span></div>
              <div className="strength"><span role="status">{locked ? "Signal locked" : "Signal strength"}</span><strong>{strength}%</strong></div>
            </div>
            <Spectrum strength={strength} locked={locked} />
            <div className="display-caption"><span>−20</span><span>0 dB</span><span>+20</span></div>
          </div>
          <div className="tuning">
            <button className="step" type="button" onClick={() => tune(-band.step)} disabled={frequency <= band.min} aria-label="Decrease frequency">−</button>
            <div className="dial">
              <label className="sr-only" htmlFor="frequency">Tuning frequency</label>
              <input id="frequency" type="range" min={band.min} max={band.max} step={band.step} value={frequency}
                aria-valuetext={frequency.toFixed(1) + " megahertz"} onChange={(event) => setFrequency(Number(event.target.value))} />
              <div aria-hidden="true"><span>88</span><span>93</span><span>98</span><span>103</span><span>108</span></div>
            </div>
            <button className="step" type="button" onClick={() => tune(band.step)} disabled={frequency >= band.max} aria-label="Increase frequency">+</button>
          </div>
          <p className="receiver-note">{audio.error || "Use the slider to scan. Use + and − to fine-tune."}</p>
          {locked && <a className="jump" href="#dispatch-title">Read the transmission ↓</a>}
        </section>

        <section className="dispatch" aria-labelledby="dispatch-title">
          <div className="module-title"><h2 id="dispatch-title">Dispatch</h2><span>{channel.time} received</span></div>
          <h3>{channel.title}</h3>
          {locked || solved ? <>
            <blockquote><cite>{channel.voice}</cite><p>{channel.message}</p></blockquote>
            {solved ? <div className="outcome" role="status">
              <strong>{allSolved ? "Shift complete" : "Reply delivered"}</strong><p>{channel.outcome}</p>
              {allSolved ? <button className="next" onClick={restart}>Start a new shift</button>
                : <button className="next" onClick={() => openChannel(transmissions.find(({ id }) => !completed.includes(id)))}>Next transmission →</button>}
            </div> : <>
              <p className="question">{channel.question}</p>
              <div className="replies">{channel.replies.map((reply, index) => <button key={reply}
                onClick={() => dispatch(index)} disabled={!locked || failedReply === index}>{reply}<span aria-hidden="true">↗</span></button>)}</div>
              {failedReply !== null && <p className="mistake" role="status">That reply misses a clue. Read the message and try another.</p>}
            </>}
          </> : <div className="awaiting" role="status">
            <span className="static" aria-hidden="true">···</span>
            <p>Waiting for a clear signal.</p>
            <span>Find the strongest point on the dial to open the message.</span>
          </div>}
        </section>
      </div>
    </main>
    <footer><p>Night Relay</p><p>{allSolved ? "All transmissions delivered." : "Your shift is saved on this device."}</p></footer>
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);

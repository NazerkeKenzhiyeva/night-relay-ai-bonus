import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { InspectDialog } from "./InspectDialog.jsx";
import { branches, ending, freshGame, items, opening, rooms, speakers, zones } from "./kiosk.js";
import "./styles.css";

function Brand() {
  return <span className="brand"><span className="mark" aria-hidden="true">✦</span>Night Relay</span>;
}

function Intro({ onStart, onHelp }) {
  return <main className="shell intro-shell">
    <header className="top">
      <Brand />
      <button className="reset" type="button" onClick={onHelp}>Как играть</button>
    </header>
    <section className="cover" aria-labelledby="cover-title">
      <div className="cover-copy">
        <h1 id="cover-title">Night <em>Relay</em></h1>
        <p className="cover-subtitle">Посылка, которая не умеет молчать</p>
        <p className="cover-story">До последнего трамвая пять минут. У тебя одна доставка, сломанный терминал и коробка, которая слишком много знает.</p>
        <button type="button" className="start" onClick={onStart}>Начать смену <span aria-hidden="true">→</span></button>
      </div>
    </section>
  </main>;
}

function objective({ inventory, lamps, stamped }) {
  if (stamped) return "Талон готов. Следующая остановка — трамвай.";
  if (!inventory.ticket) return "Задача: найди талон на последний трамвай.";
  if (!lamps.every(Boolean)) return "Талон найден. Нужно включить терминал.";
  if (!inventory.route) return "Терминал работает. Узнай номер маршрута по радио.";
  return "Осталось собрать код из подсказок и напечатать талон.";
}

function App() {
  const [entered, setEntered] = useState(false);
  const [game, setGame] = useState(freshGame);
  const [object, setObject] = useState(null);
  const imageRef = useRef(null);
  const dragStart = useRef(null);
  const { branch, step, inventory, lamps, zone, stamped, shakes } = game;
  const dialogue = stamped ? ending(branch) : branch ? branches[branch].beats : opening;
  const beat = dialogue[step];

  function chooseZone(nextZone) {
    setGame((previous) => ({ ...previous, zone: nextZone }));
  }

  function collect(name) {
    setGame((previous) => ({ ...previous, inventory: { ...previous.inventory, [name]: items[name] } }));
  }

  function inspect(name) {
    if (name === "notebook") collect("notebook");
    setObject(name);
  }

  function installFuse() {
    setGame((previous) => {
      const inventory = { ...previous.inventory };
      delete inventory.fuse;
      return { ...previous, installed: true, inventory };
    });
  }

  function flipLamp(index) {
    setGame((previous) => ({
      ...previous,
      lamps: previous.lamps.map((on, lamp) =>
        lamp === index || lamp === (index + 1) % previous.lamps.length ? !on : on),
    }));
  }

  function printTicket() {
    setObject(null);
    setGame((previous) => ({
      ...previous,
      stamped: true,
      step: 0,
      zone: "talk",
      inventory: { ...previous.inventory, ticket: items.stamped },
    }));
  }

  function restart() {
    dragStart.current = null;
    setGame(freshGame());
    setObject(null);
  }

  function advance() {
    if (step === dialogue.length - 1) {
      if (stamped) restart();
      else chooseZone("counter");
      return;
    }
    const next = dialogue[step + 1];
    setGame((previous) => ({
      ...previous,
      step: step + 1,
      inventory: next.reward && !stamped
        ? { ...previous.inventory, conversation: { name: "Разговор у стойки", note: next.reward } }
        : previous.inventory,
    }));
  }

  function animateShake() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    imageRef.current?.animate(
      [{ transform: "translateX(0)" }, { transform: "scale(1.02) translateX(4px)" },
        { transform: "scale(1.02) translateX(-4px)" }, { transform: "translateX(0)" }],
      { duration: 300, easing: "ease-out" },
    );
  }

  function gesture() {
    if (beat.action === "peel") {
      advance();
    } else if (beat.action === "shake") {
      animateShake();
      if (shakes === 2) advance();
      else setGame((previous) => ({ ...previous, shakes: previous.shakes + 1 }));
    }
  }

  function startDrag(event) {
    if (beat.action !== "peel") return;
    dragStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const start = dragStart.current;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 22) return;
    dragStart.current = null;
    gesture();
  }

  const cancelDrag = () => { dragStart.current = null; };

  return <>
    {entered ? <main className="shell">
      <header className="top">
        <button className="brand home" type="button" onClick={() => { restart(); setEntered(false); }} aria-label="На главную"><Brand /></button>
        <div className="top-actions">
          <button className="bag" type="button" onClick={() => inspect("bag")}>Сумка · {Object.keys(inventory).length}</button>
          <button className="reset" type="button" onClick={restart}>Начать заново</button>
        </div>
      </header>
      <div className="chapter"><h1>Ночной киоск</h1></div>
      <div className="stage">
        <nav className="zones" aria-label="Части киоска">
          {Object.entries(zones).map(([key, label]) => <button key={key} type="button" data-zone={key}
            aria-pressed={zone === key} onClick={() => chooseZone(key)}>{label}</button>)}
        </nav>
        <div className="art" data-zone={zone}>
          <img ref={imageRef} src="/scenes/kiosk.png" width="1672" height="941"
            alt="Мира и говорящая посылка у стойки ночного киоска. Смотритель Лев ждёт ответа." />
        </div>
        <section className="dialogue" aria-label={zones[zone]}>
          <p className="case-status" role="status">{objective(game)}</p>
          {zone === "talk" ? <>
            <div className="speech" role="status">
              <span className="portrait" data-speaker={beat.who} aria-hidden="true" />
              <div><p className="speaker">{speakers[beat.who]}</p><p className="line">{beat.text}</p></div>
            </div>
            {beat.choices ? <div className="options" aria-label="Выбери действие">
              {Object.entries(branches).map(([key, { label }]) => <button key={key} className="option" type="button" data-branch={key}
                onClick={() => setGame((previous) => ({ ...previous, branch: key, step: 0 }))}>{label}</button>)}
            </div> : beat.action ? <div className="gesture">
              <p>{beat.action === "peel" ? "Потяни за уголок наклейки или нажми на неё."
                : "Три раза встряхни коробку, чтобы она выдала подсказку."}</p>
              <button type="button" data-mode={beat.action} onClick={gesture}
                onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={cancelDrag} onPointerCancel={cancelDrag}
                onLostPointerCapture={cancelDrag}>
                {beat.action === "peel" ? "Отклеить уголок ↗" : "Потрясти · " + shakes + " / 3"}
              </button>
            </div> : <>
              {beat.reward && <p className="reward">{beat.reward}</p>}
              <button type="button" className="next" onClick={advance}>
                {beat.reward ? (stamped ? "Сыграть ещё раз ↺" : "К прилавку →") : "Дальше →"}
              </button>
            </>}
          </> : <div className="area">
            <p className="line">{rooms[zone].text}</p>
            <div className="options">
              {rooms[zone].objects.map(([key, label, detail]) => <button key={key} type="button" className="option" data-open={key}
                onClick={() => inspect(key)}>{label}<small>{detail}</small></button>)}
            </div>
          </div>}
        </section>
      </div>
    </main> : <Intro onStart={() => setEntered(true)} onHelp={() => inspect("help")} />}

    {object && <InspectDialog key={object} object={object} game={game} onClose={() => setObject(null)}
      onCollect={collect} onInstall={installFuse} onSwitch={flipLamp} onStamp={printTicket} />}
  </>;
}

createRoot(document.getElementById("root")).render(<App />);

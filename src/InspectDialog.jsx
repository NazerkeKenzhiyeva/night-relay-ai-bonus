import React, { useEffect, useRef, useState } from "react";
import { items } from "./kiosk.js";

const titles = {
  help: "Как играть", bag: "Сумка Миры", drawer: "Ящик прилавка", notebook: "Блокнот Льва",
  power: "Щиток", radio: "Радио", terminal: "Терминал",
};

export function InspectDialog({ object, game, onClose, onCollect, onInstall, onSwitch, onStamp }) {
  const ref = useRef(null);
  const [result, setResult] = useState("");
  const { inventory, installed, lamps, stamped } = game;
  const powered = lamps.every(Boolean);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  function take(name, message) {
    onCollect(name);
    setResult(message);
  }

  function submit(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    if (!inventory.route) setResult("Сначала послушай объявление о маршруте по радио.");
    else if (code !== "037") setResult("Код не подошёл. Проверь номер вагона и номер маршрута.");
    else onStamp();
  }

  let details;
  switch (object) {
    case "help":
      details = <ol className="inventory">
        <li>Поговори со Львом и реши, верить ли коробке.</li>
        <li>Осмотри прилавок и подсобку. Во всплывающих окнах можно брать предметы и пользоваться приборами.</li>
        <li>Сверяй подсказки в сумке, чтобы напечатать талон на последний трамвай.</li>
      </ol>;
      break;
    case "bag":
      details = Object.keys(inventory).length ? <ul className="inventory">
        {Object.entries(inventory).map(([id, { name, note }]) => <li key={id}><strong>{name}</strong><p>{note}</p></li>)}
      </ul> : <p>Пока пусто. Осмотрись у прилавка и поговори со Львом.</p>;
      break;
    case "drawer":
      details = <>
        <p>Между монетами и пуговицами видны две вещи, которые могут пригодиться.</p>
        <div className="modal-buttons">
          <button type="button" className="option" data-item="ticket" disabled={Boolean(inventory.ticket || stamped)}
            onClick={() => take("ticket", "Талон в сумке.")}>Взять талон № 03</button>
          <button type="button" className="option" data-item="fuse" disabled={Boolean(inventory.fuse || installed)}
            onClick={() => take("fuse", "Предохранитель в сумке.")}>Взять предохранитель</button>
        </div>
      </>;
      break;
    case "notebook":
      details = <>
        <p>«Ночное расписание: <strong>FM 93</strong>. Если терминал гаснет, проверь щиток».</p>
        <p>«Для печати сначала вводим <strong>две цифры вагона</strong>, затем <strong>номер маршрута</strong>».</p>
      </>;
      break;
    case "power":
      details = installed ? <>
        <p>Зажги все четыре лампы. Каждый переключатель меняет свою лампу и следующую справа. Последняя связана с первой.</p>
        <div className="switches">
          {lamps.map((on, index) => <button key={index} type="button" className="option" data-switch={index}
            aria-pressed={on} disabled={powered} onClick={() => { onSwitch(index); setResult(""); }}>
            Лампа {index + 1} · {on ? "горит" : "погасла"}
          </button>)}
        </div>
        {powered && <p role="status">Все лампы горят! Теперь можно включить радио.</p>}
      </> : <>
        <p>Гнездо пустое. Без предохранителя переключатели не работают.</p>
        <button type="button" className="option" data-install disabled={!inventory.fuse}
          onClick={() => { onInstall(); setResult("Предохранитель установлен."); }}>Установить предохранитель</button>
      </>;
      break;
    case "radio":
      details = powered ? <>
        <p>Поймай частоту с ночным расписанием.</p>
        <div className="modal-buttons">
          {[88, 93, 97].map((frequency) => <button type="button" key={frequency} className="option" data-frequency={frequency}
            onClick={() => frequency === 93 ? take("route", "Диспетчер: «Последний трамвай, маршрут семь».")
              : setResult("Только шипение. Нужная частота должна быть где-то записана.")}>FM {frequency}</button>)}
        </div>
      </> : <p>Динамик молчит. Радио включится, когда заработает щиток.</p>;
      break;
    case "terminal":
      if (stamped) details = <p>Талон уже напечатан. Лев ждёт у стойки.</p>;
      else if (!powered) details = <p>Экран погас. Сначала восстанови питание в подсобке.</p>;
      else if (!inventory.ticket) details = <p>Вставь талон. Поищи бланк в ящике прилавка.</p>;
      else details = <>
        <p>Терминал ждёт три цифры. Порядок для кода записан в блокноте.</p>
        <form className="code-form" onSubmit={submit}>
          <label>Код талона<input name="code" inputMode="numeric" maxLength={3} pattern="[0-9]{3}" autoComplete="off" required /></label>
          <button type="submit" className="option">Напечатать</button>
        </form>
      </>;
      break;
  }

  return <dialog ref={ref} aria-labelledby="object-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="modal-head">
      <h2 id="object-title">{titles[object]}</h2>
      <button type="button" aria-label="Закрыть окно" onClick={onClose}>✕</button>
    </div>
    <div className="modal-body">{details}</div>
    <p className="modal-result" role="status">{result}</p>
  </dialog>;
}

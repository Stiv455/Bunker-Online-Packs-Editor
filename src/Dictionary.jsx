import React, { useEffect, useState } from "react";
import { customSwears, maskSwearLetter, saveCustomSwears } from "./swearWords.js";

function splitWords(value) {
  return String(value || "")
    .split(/[\s,;]+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 2);
}

export default function Dictionary({ onClose, onError, onInfo }) {
  const [words, setWords] = useState(() => customSwears());
  const [draft, setDraft] = useState("");

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function add(e) {
    e.preventDefault();
    const parts = splitWords(draft);
    if (!parts.length) {
      onError("Нужно слово от 2 букв");
      return;
    }
    const before = new Set(words.map((word) => word.toLowerCase()));
    const next = saveCustomSwears([...words, ...parts]);
    setWords(next);
    setDraft("");
    const added = next.filter((word) => !before.has(word.toLowerCase()));
    onInfo(added.length ? `Сохранено` : "Такие слова уже есть");
  }

  function remove(word) {
    setWords(saveCustomSwears(words.filter((item) => item.toLowerCase() !== word.toLowerCase())));
  }

  return (
    <div className="popup" onMouseDown={onClose}>
      <div className="about dict" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-labelledby="dict-title">
        <button type="button" className="popup__closeBtn" onClick={onClose} aria-label="Закрыть">
          ×
        </button>
        <h2 id="dict-title">Словарь</h2>
        <p className="muted">Cлова для обхода требуемые обхода цензуры.</p>
        <p className="muted">При сохранении пака в каждом меняется одна буква.</p>
        <form className="dict-add" onSubmit={add}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Слово или несколько через запятую"
            autoFocus
          />
          <button type="submit">Добавить</button>
        </form>
        {words.length ? (
          <ul className="dict-list">
            {words.map((word) => (
              <li key={word.toLowerCase()} className="dict-row">
                <span>
                  {word} <em className="dict-swap">→ {maskSwearLetter(word)}</em>
                </span>
                <button type="button" className="tiny ghost" onClick={() => remove(word)}>
                  Убрать
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Пока что пусто.</p>
        )}
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from "react";

export default function DebugDock({ enabled }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [copied, setCopied] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (!window.packApi?.onDebug) return undefined;
    let alive = true;
    const stop = window.packApi.onDebug((entry) => {
      setItems((prev) => (prev.some((item) => item.id === entry.id) ? prev : [...prev, entry].slice(-40)));
      setActiveId(entry.id);
    });
    window.packApi.debugLog().then((list) => {
      if (!alive) return;
      const rows = Array.isArray(list) ? list : [];
      setItems((prev) => {
        const map = new Map();
        for (const item of [...rows, ...prev]) map.set(item.id, item);
        return [...map.values()].slice(-40);
      });
      if (rows.length) setActiveId((id) => id ?? rows[rows.length - 1].id);
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, []);

  useEffect(() => {
    setOpen(Boolean(enabled));
  }, [enabled]);

  useEffect(() => {
    const node = listRef.current;
    if (!node || !open) return;
    node.scrollTop = node.scrollHeight;
  }, [items, open]);

  const active = items.find((item) => item.id === activeId) || items[items.length - 1] || null;

  async function copyText() {
    if (!active?.text) return;
    try {
      await navigator.clipboard.writeText(active.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  async function clearLog() {
    await window.packApi.debugClear();
    setItems([]);
    setActiveId(null);
  }

  if (!enabled) return null;

  if (!open) {
    const last = items[items.length - 1];
    return (
      <button type="button" className="debug-toggle" onClick={() => setOpen(true)}>
        Отладка{last ? ` · ${last.method} ${last.path} · ${last.status || "сеть"}` : ""}
      </button>
    );
  }

  return (
    <section className="debug-screen">
      <header className="debug-head">
        <strong>Отладка</strong>
        <div className="row">
          <button type="button" className="tiny ghost" onClick={copyText} disabled={!active}>
            {copied ? "Скопировано" : "Копировать"}
          </button>
          <button type="button" className="tiny ghost" onClick={clearLog} disabled={!items.length}>
            Очистить
          </button>
          <button type="button" className="tiny ghost" onClick={() => setOpen(false)}>
            Скрыть
          </button>
        </div>
      </header>
      <div className="debug-layout">
        <div className="debug-main">
          {active ? (
            <>
              <p className="debug-meta">
                <span>{active.time}</span>
                <span>
                  {active.method} {active.path}
                </span>
                <span className={active.ok ? "ok" : "err"}>{active.status || "сеть"}</span>
              </p>
              <pre className="debug-body">{active.text}</pre>
            </>
          ) : (
            <p className="muted">Пока что пусто.</p>
          )}
        </div>
        <aside className="debug-side" ref={listRef}>
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`debug-item${item.id === active?.id ? " on" : ""}${item.ok ? "" : " bad"}`}
              onClick={() => setActiveId(item.id)}
            >
              <span>{item.time}</span>
              <span>
                {item.method} {item.path}
              </span>
              <span>{item.status || "сеть"}</span>
            </button>
          ))}
        </aside>
      </div>
    </section>
  );
}

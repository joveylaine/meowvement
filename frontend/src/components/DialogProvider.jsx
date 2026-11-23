import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const DialogContext = createContext();

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [toasts, setToasts] = useState([]);
  const resolver = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setDialog({
          title: 'Are you sure?',
          message: '',
          confirmText: 'Confirm',
          cancelText: 'Cancel',
          danger: false,
          ...options,
        });
      }),
    []
  );

  const close = (result) => {
    if (resolver.current) resolver.current(result);
    resolver.current = null;
    setDialog(null);
  };

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog]);

  return (
    <DialogContext.Provider value={{ confirm, notify }}>
      {children}

      {dialog && (
        <div className="modal-backdrop" onClick={() => close(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={dialog.danger ? 'modal-icon danger' : 'modal-icon'}>
              {dialog.danger ? '!' : '?'}
            </div>
            <h3 id="modal-title">{dialog.title}</h3>
            {dialog.message && <p>{dialog.message}</p>}
            <div className="modal-actions">
              <button className="btn secondary" onClick={() => close(false)}>
                {dialog.cancelText}
              </button>
              <button className={dialog.danger ? 'btn danger' : 'btn'} onClick={() => close(true)} autoFocus>
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={t.type === 'error' ? 'toast error' : 'toast'}>
            {t.message}
          </div>
        ))}
      </div>
    </DialogContext.Provider>
  );
}

export const useDialog = () => useContext(DialogContext);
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
            className="mv-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mv-dialog-top">
              <div className="mv-dialog-heading">
                <span className={`mv-dialog-eyebrow ${dialog.danger ? 'danger' : ''}`}>
                  {dialog.danger ? 'Please Confirm' : 'Meowvement'}
                </span>
                <h3 id="modal-title">{dialog.title}</h3>
              </div>

              <button
                type="button"
                className="mv-dialog-close"
                onClick={() => close(false)}
                aria-label="Close dialog"
              >
                &times;
              </button>
            </div>

            {dialog.message && (
              <div className="mv-dialog-body">
                {dialog.message}
              </div>
            )}

            <div className="mv-dialog-actions">
              <button type="button" className="btn secondary" onClick={() => close(false)}>
                {dialog.cancelText}
              </button>
              <button
                type="button"
                className={dialog.danger ? 'btn danger' : 'btn'}
                onClick={() => close(true)}
                autoFocus
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`mv-toast ${t.type === 'error' ? 'error' : ''}`}>
            <span className="mv-toast-dot" aria-hidden="true">
              {t.type === 'error' ? '!' : '✓'}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </DialogContext.Provider>
  );
}

export const useDialog = () => useContext(DialogContext);
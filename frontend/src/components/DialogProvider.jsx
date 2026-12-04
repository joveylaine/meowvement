import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSavedCatAvatar } from './CatAvatar';
import SuccessDialog from './SuccessDialog';

const DialogContext = createContext();

function getCurrentUserMeta() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return { id: null, full_name: 'Meowvement' };
    return JSON.parse(raw) || { id: null, full_name: 'Meowvement' };
  } catch {
    return { id: null, full_name: 'Meowvement' };
  }
}

function buildSuccessDialog(input) {
  if (typeof input === 'object' && input !== null) {
    return {
      eyebrow: input.eyebrow || 'Success',
      title: input.title || 'Action Completed',
      message: input.message || '',
      buttonText: input.buttonText || 'OK',
    };
  }

  const message = String(input || '');
  const lower = message.toLowerCase();

  if (lower.includes('added to shelter')) {
    return { eyebrow: 'Shelter Catalog', title: 'Cat Added to Shelter', message };
  }
  if (lower.includes('deleted')) {
    if (lower.includes('report')) {
      return { eyebrow: 'Report Removed', title: 'Stray Report Deleted', message };
    }
    if (lower.includes('request')) {
      return { eyebrow: 'Adoption Review', title: 'Adoption Request Deleted', message };
    }
    return { eyebrow: 'Shelter Catalog', title: 'Record Deleted', message };
  }
  if (lower.includes('cancelled')) {
    return { eyebrow: 'Application Cancelled', title: 'Adoption Request Cancelled', message };
  }
  if (lower.includes('marked as') || lower.includes('updated') || lower.includes('saved')) {
    if (lower.includes('report')) {
      return { eyebrow: 'Rescue Triage', title: 'Stray Report Updated', message };
    }
    if (lower.includes('request')) {
      return { eyebrow: 'Adoption Review', title: 'Adoption Request Updated', message };
    }
    if (lower.includes('profile') || lower.includes('password')) {
      return { eyebrow: 'Account Settings', title: 'Account Updated', message };
    }
    return { eyebrow: 'Shelter Catalog', title: 'Changes Saved', message };
  }

  return { eyebrow: 'Meowvement', title: 'Action Completed', message };
}

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [successDialog, setSuccessDialog] = useState(null);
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
    if (type === 'error') {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message, type }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
      return;
    }

    setSuccessDialog(buildSuccessDialog(message));
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog]);

  const currentUser = getCurrentUserMeta();

  return (
    <DialogContext.Provider value={{ confirm, notify }}>
      {children}

      <SuccessDialog
        dialog={successDialog}
        onClose={() => setSuccessDialog(null)}
        avatarId={getSavedCatAvatar(currentUser?.id)}
        userName={currentUser?.full_name || 'Meowvement'}
      />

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
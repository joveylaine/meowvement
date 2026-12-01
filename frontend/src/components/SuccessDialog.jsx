import { useEffect } from 'react';
import CatAvatar from './CatAvatar';

export default function SuccessDialog({ dialog, onClose, avatarId = 'tuxedo', userName = 'Meowvement' }) {
  useEffect(() => {
    if (!dialog) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dialog, onClose]);

  if (!dialog) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mv-success-dialog-title"
    >
      <div className="mv-dialog" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="mv-dialog-close"
          onClick={onClose}
          aria-label="Close pop-up"
        >
          &times;
        </button>

        <div className="mv-dialog-top">
          <div className="mv-dialog-cat">
            <CatAvatar avatarId={avatarId} name={userName} size={40} />
          </div>
          <div className="mv-dialog-heading">
            <span className="mv-dialog-eyebrow">{dialog.eyebrow || 'Success'}</span>
            <h3 id="mv-success-dialog-title">{dialog.title}</h3>
          </div>
        </div>

        <div className="mv-dialog-body">{dialog.message}</div>

        <div className="mv-dialog-actions">
          <button type="button" className="btn" onClick={onClose}>
            {dialog.buttonText || 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}
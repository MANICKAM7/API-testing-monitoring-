import { useState } from 'react';
import api from '../services/api';

const AddApiModal = ({ isOpen, onClose, onApiAdded }) => {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedUrl = url.trim();

    if (trimmedName.length < 2) {
      setError('API name must be at least 2 characters.');
      return;
    }

    try {
      const parsed = new URL(trimmedUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setError('URL must start with http:// or https://.');
        return;
      }
    } catch {
      setError('Please enter a valid URL (e.g., https://api.github.com).');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/apis', {
        name: trimmedName,
        url: trimmedUrl,
      });

      setName('');
      setUrl('');
      onApiAdded(data.api);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to add API. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
      <div className="modal-card-custom">
        <div className="modal-header-custom">
          <h5 className="section-title">Add New API Monitor</h5>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body-custom">
          {error && (
            <div className="alert alert-danger py-2 px-3 small" role="alert">
              {error}
            </div>
          )}

          <div className="mb-3">
            <label htmlFor="apiNameInput" className="form-label auth-label">
              API Name
            </label>
            <input
              id="apiNameInput"
              type="text"
              className="form-control saas-input"
              placeholder="e.g., GitHub Public API"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="apiUrlInput" className="form-label auth-label">
              API URL
            </label>
            <input
              id="apiUrlInput"
              type="url"
              className="form-control saas-input mono-text"
              placeholder="https://api.github.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <div className="form-text text-muted-saas mt-1">
              Public HTTP/HTTPS endpoints only. An initial check runs automatically.
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn-outline-saas"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-saas"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm" />
                  <span>Adding & Checking...</span>
                </>
              ) : (
                <>
                  <i className="bi bi-plus-lg" />
                  <span>Add API</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddApiModal;

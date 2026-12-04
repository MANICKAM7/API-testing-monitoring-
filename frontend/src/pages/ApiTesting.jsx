import { useState } from 'react';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import TopNavbar from '../components/TopNavbar';
import StatusBadge from '../components/StatusBadge';

const createEmptyRow = () => ({ key: '', value: '' });

const formatResponseData = (data) => {
  if (data === null || data === undefined) {
    return 'No response body.';
  }
  if (typeof data === 'string') {
    return data || 'Empty response body.';
  }
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
};

const ApiTesting = () => {
  // Section 1: Request state
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');

  // Section 2: Configuration tabs (headers, params, body)
  const [activeTab, setActiveTab] = useState('headers');
  const [headers, setHeaders] = useState([
    { key: 'Content-Type', value: 'application/json' },
  ]);
  const [params, setParams] = useState([createEmptyRow()]);
  const [bodyText, setBodyText] = useState('');

  // Section 3: Response & UI state
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [responseResult, setResponseResult] = useState(null);

  const handleRowChange = (setter, index, field, newValue) => {
    setter((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: newValue } : row
      )
    );
  };

  const handleAddRow = (setter) => {
    setter((prev) => [...prev, createEmptyRow()]);
  };

  const handleRemoveRow = (setter, index) => {
    setter((prev) => {
      const updated = prev.filter((_, idx) => idx !== index);
      return updated.length > 0 ? updated : [createEmptyRow()];
    });
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    setValidationError('');
    setResponseResult(null);

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setValidationError('Please enter an API URL.');
      return;
    }

    // Validate URL format on the client before sending
    try {
      const parsed = new URL(trimmedUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setValidationError('URL must start with http:// or https://.');
        return;
      }
    } catch {
      setValidationError('Please enter a valid URL (e.g., https://jsonplaceholder.typicode.com/posts).');
      return;
    }

    // Validate JSON body for POST and PUT
    if ((method === 'POST' || method === 'PUT') && bodyText.trim() !== '') {
      try {
        JSON.parse(bodyText);
      } catch {
        setValidationError('Invalid JSON in Body tab. Please fix JSON syntax before sending.');
        setActiveTab('body');
        return;
      }
    }

    setLoading(true);
    try {
      const { data } = await api.post('/testing/send', {
        method,
        url: trimmedUrl,
        headers,
        params,
        body: method === 'POST' || method === 'PUT' ? bodyText : undefined,
      });

      setResponseResult(data.result);
    } catch (err) {
      const message =
        err.response?.data?.message || 'Failed to send API request.';
      setResponseResult({
        status: 'FAILURE',
        statusCode: null,
        responseTime: 0,
        data: null,
        errorMessage: message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-main">
        <TopNavbar title="API Testing" />

        <main className="dashboard-content">
          <div className="welcome-banner">
            <div>
              <h2 className="welcome-title">API Testing</h2>
              <p className="welcome-subtitle">
                Manually test GET, POST, PUT, and DELETE endpoints and inspect real responses.
              </p>
            </div>
          </div>

          {validationError && (
            <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
              {validationError}
            </div>
          )}

          {/* Section 1: API Request */}
          <section className="testing-request-card">
            <div className="section-header">
              <h3 className="section-title">1. API Request</h3>
            </div>
            <form onSubmit={handleSendRequest} className="testing-card-body">
              <div className="testing-request-row">
                <select
                  className="form-select saas-select testing-method-select"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  aria-label="HTTP Method"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>

                <input
                  type="url"
                  className="form-control saas-input mono-text testing-url-input"
                  placeholder="https://jsonplaceholder.typicode.com/posts"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                />

                <button
                  type="submit"
                  className="btn-primary-saas"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <i className="bi bi-send" />
                      <span>Send Request</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Section 2: Request Configuration */}
          <section className="testing-config-card">
            <div className="testing-tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'headers'}
                className={`testing-tab-btn ${activeTab === 'headers' ? 'active' : ''}`}
                onClick={() => setActiveTab('headers')}
              >
                Headers
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'params'}
                className={`testing-tab-btn ${activeTab === 'params' ? 'active' : ''}`}
                onClick={() => setActiveTab('params')}
              >
                Params
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'body'}
                className={`testing-tab-btn ${activeTab === 'body' ? 'active' : ''}`}
                onClick={() => setActiveTab('body')}
              >
                Body
              </button>
            </div>

            <div className="testing-card-body">
              {activeTab === 'headers' && (
                <div>
                  <p className="text-muted-saas small mb-3">
                    Add HTTP headers such as <code>Authorization</code> or <code>Content-Type</code>.
                  </p>
                  {headers.map((row, index) => (
                    <div className="testing-kv-row" key={`header-${index}`}>
                      <input
                        type="text"
                        className="form-control saas-input testing-kv-input"
                        placeholder="Header Key (e.g., Authorization)"
                        value={row.key}
                        onChange={(e) =>
                          handleRowChange(setHeaders, index, 'key', e.target.value)
                        }
                      />
                      <input
                        type="text"
                        className="form-control saas-input testing-kv-input"
                        placeholder="Header Value (e.g., Bearer token)"
                        value={row.value}
                        onChange={(e) =>
                          handleRowChange(setHeaders, index, 'value', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => handleRemoveRow(setHeaders, index)}
                        title="Remove Header"
                      >
                        <i className="bi bi-trash3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-outline-saas mt-1"
                    onClick={() => handleAddRow(setHeaders)}
                  >
                    <i className="bi bi-plus-lg" />
                    <span>Add Header</span>
                  </button>
                </div>
              )}

              {activeTab === 'params' && (
                <div>
                  <p className="text-muted-saas small mb-3">
                    Add URL query parameters to append to your request.
                  </p>
                  {params.map((row, index) => (
                    <div className="testing-kv-row" key={`param-${index}`}>
                      <input
                        type="text"
                        className="form-control saas-input testing-kv-input"
                        placeholder="Param Key (e.g., userId)"
                        value={row.key}
                        onChange={(e) =>
                          handleRowChange(setParams, index, 'key', e.target.value)
                        }
                      />
                      <input
                        type="text"
                        className="form-control saas-input testing-kv-input"
                        placeholder="Param Value (e.g., 1)"
                        value={row.value}
                        onChange={(e) =>
                          handleRowChange(setParams, index, 'value', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => handleRemoveRow(setParams, index)}
                        title="Remove Param"
                      >
                        <i className="bi bi-trash3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-outline-saas mt-1"
                    onClick={() => handleAddRow(setParams)}
                  >
                    <i className="bi bi-plus-lg" />
                    <span>Add Param</span>
                  </button>
                </div>
              )}

              {activeTab === 'body' && (
                <div>
                  <p className="text-muted-saas small mb-2">
                    Enter raw JSON payload. JSON body is sent only for <strong>POST</strong> and <strong>PUT</strong> requests.
                  </p>
                  <textarea
                    className="form-control saas-input mono-text testing-body-textarea"
                    placeholder={'{\n  "title": "APIWatch Test",\n  "body": "Hello World",\n  "userId": 1\n}'}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    disabled={method === 'GET' || method === 'DELETE'}
                  />
                  {(method === 'GET' || method === 'DELETE') && (
                    <div className="form-text text-muted-saas mt-2">
                      Body input is disabled for {method} requests. Switch to POST or PUT to send a JSON body.
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Section 3: API Response */}
          <section className="testing-response-card">
            <div className="section-header">
              <h3 className="section-title">3. API Response</h3>

              {responseResult && (
                <div className="testing-response-meta">
                  <StatusBadge status={responseResult.status} />
                  <span className="testing-meta-pill mono-text">
                    Status: {responseResult.statusCode ?? 'N/A'}
                  </span>
                  <span className="testing-meta-pill mono-text">
                    Time: {responseResult.responseTime} ms
                  </span>
                </div>
              )}
            </div>

            <div className="testing-card-body">
              {loading ? (
                <div className="text-center py-4 text-muted-saas">
                  <div className="spinner-border text-primary me-2" role="status" />
                  <span>Sending request...</span>
                </div>
              ) : !responseResult ? (
                <div className="empty-state py-4">
                  <div className="empty-state-icon">
                    <i className="bi bi-terminal" />
                  </div>
                  <p className="mb-1 fw-semibold">No response yet</p>
                  <p className="small mb-0">
                    Enter an API URL above and click &quot;Send Request&quot; to see the response.
                  </p>
                </div>
              ) : (
                <>
                  {responseResult.errorMessage && (
                    <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
                      <strong>Error:</strong> {responseResult.errorMessage}
                    </div>
                  )}

                  <pre className="testing-response-pre mono-text">
                    {formatResponseData(responseResult.data)}
                  </pre>
                </>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ApiTesting;

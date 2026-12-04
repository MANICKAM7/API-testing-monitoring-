import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import TopNavbar from '../components/TopNavbar';
import StatusBadge from '../components/StatusBadge';
import ResponseTimeChart from '../components/ResponseTimeChart';

const ApiDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [apiItem, setApiItem] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const fetchDetails = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get(`/apis/${id}`);
      setApiItem(data.api);
      setHistory(data.history);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load API monitoring details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleManualCheck = async () => {
    setChecking(true);
    setError('');
    try {
      await api.post(`/apis/${id}/check`);
      await fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Manual check failed.');
    } finally {
      setChecking(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${apiItem?.name}" and all its monitoring history?`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await api.delete(`/apis/${id}`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete API.');
      setDeleting(false);
    }
  };

  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-main">
        <TopNavbar title="API Details" />

        <main className="dashboard-content">
          <div className="mb-3">
            <Link to="/dashboard" className="btn-outline-saas">
              <i className="bi bi-arrow-left" />
              <span>Back to Dashboard</span>
            </Link>
          </div>

          {error && (
            <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="app-card p-5 text-center text-muted-saas">
              <div className="spinner-border text-primary me-2" role="status" />
              <span>Loading API details...</span>
            </div>
          ) : !apiItem ? (
            <div className="app-card p-5 text-center text-muted-saas">
              <p className="mb-0">API endpoint could not be found.</p>
            </div>
          ) : (
            <>
              <div className="details-header-card">
                <div className="details-title-row">
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                      <h2 className="details-api-name mb-0">{apiItem.name}</h2>
                      <StatusBadge status={apiItem.status} />
                    </div>
                    <a
                      href={apiItem.url}
                      target="_blank"
                      rel="noreferrer"
                      className="details-api-url mono-text"
                    >
                      {apiItem.url}
                    </a>
                  </div>

                  <div className="details-actions">
                    <button
                      type="button"
                      className="btn-primary-saas"
                      onClick={handleManualCheck}
                      disabled={checking || deleting}
                    >
                      {checking ? (
                        <>
                          <span className="spinner-border spinner-border-sm" />
                          <span>Checking...</span>
                        </>
                      ) : (
                        <>
                          <i className="bi bi-arrow-clockwise" />
                          <span>Manual Check API</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn-danger-outline"
                      onClick={handleDelete}
                      disabled={checking || deleting}
                    >
                      <i className="bi bi-trash3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>

              {apiItem.lastErrorMessage && (
                <div className="error-alert-box">
                  <i className="bi bi-exclamation-octagon me-2" />
                  <strong>Latest Error:</strong> {apiItem.lastErrorMessage}
                </div>
              )}

              <div className="row g-3 mb-4">
                <div className="col-sm-6 col-lg-3">
                  <div className="metric-box">
                    <div className="metric-box-label">Latest HTTP Status</div>
                    <div className="metric-box-value mono-text">
                      {apiItem.lastStatusCode ? apiItem.lastStatusCode : 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                  <div className="metric-box">
                    <div className="metric-box-label">Response Time</div>
                    <div className="metric-box-value mono-text">
                      {typeof apiItem.lastResponseTime === 'number'
                        ? `${apiItem.lastResponseTime} ms`
                        : 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                  <div className="metric-box">
                    <div className="metric-box-label">Last Checked</div>
                    <div className="metric-box-value fs-6">
                      {apiItem.lastCheckedAt
                        ? new Date(apiItem.lastCheckedAt).toLocaleString()
                        : 'Never'}
                    </div>
                  </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                  <div className="metric-box">
                    <div className="metric-box-label">Status Changes Logged</div>
                    <div className="metric-box-value">{history.length}</div>
                  </div>
                </div>
              </div>

              <div className="chart-card">
                <h3 className="section-title mb-3">
                  Recent Response Time Trend (Last {apiItem.recentResponseTimes?.length || 0} Checks)
                </h3>
                <ResponseTimeChart samples={apiItem.recentResponseTimes} />
              </div>

              <div className="app-card">
                <div className="section-header">
                  <h3 className="section-title">
                    Status Change History
                  </h3>
                  <span className="text-muted-saas small">
                    Records are saved only on initial check or when SUCCESS/FAILURE status changes
                  </span>
                </div>

                {history.length === 0 ? (
                  <div className="empty-state">
                    <p className="mb-0">No status-change history recorded yet.</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="saas-table">
                      <thead>
                        <tr>
                          <th>Transition</th>
                          <th>Status</th>
                          <th>Result</th>
                          <th>HTTP Code</th>
                          <th>Response Time</th>
                          <th>Error Message</th>
                          <th>Checked At</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((entry) => (
                          <tr key={entry._id}>
                            <td className="mono-text small">
                              {entry.previousStatus === 'INITIAL'
                                ? 'INITIAL → ' + entry.status
                                : `${entry.previousStatus} → ${entry.status}`}
                            </td>
                            <td>
                              <StatusBadge status={entry.status} />
                            </td>
                            <td>
                              <StatusBadge status={entry.result} />
                            </td>
                            <td className="mono-text">
                              {entry.statusCode ? entry.statusCode : '—'}
                            </td>
                            <td className="mono-text">{entry.responseTime} ms</td>
                            <td className="small text-muted-saas">
                              {entry.errorMessage || '—'}
                            </td>
                            <td className="small text-muted-saas">
                              {new Date(entry.checkedAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default ApiDetails;

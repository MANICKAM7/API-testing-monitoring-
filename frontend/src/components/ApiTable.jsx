import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

const formatTime = (dateValue) => {
  if (!dateValue) return 'Never';
  return new Date(dateValue).toLocaleString();
};

const ApiTable = ({
  apis,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onManualCheck,
  onDeleteApi,
  checkingIds,
  deletingIds,
}) => {
  return (
    <div className="app-card">
      <div className="section-header">
        <h2 className="section-title">Monitored APIs ({apis.length})</h2>

        <div className="filter-toolbar">
          <div className="search-input-wrap">
            <i className="bi bi-search search-input-icon" />
            <input
              type="text"
              className="form-control saas-input search-input-field"
              placeholder="Search by name or URL..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <select
            className="form-select saas-select"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter APIs by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">SUCCESS Only</option>
            <option value="FAILURE">FAILURE Only</option>
          </select>
        </div>
      </div>

      {apis.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <i className="bi bi-hdd-network" />
          </div>
          <p className="mb-1 fw-semibold">No API endpoints found</p>
          <p className="small mb-0">
            {searchQuery || statusFilter !== 'ALL'
              ? 'Try adjusting your search or status filter.'
              : 'Click "Add API" to start monitoring your first endpoint.'}
          </p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="saas-table">
            <thead>
              <tr>
                <th>API Name & URL</th>
                <th>Status</th>
                <th>HTTP Code</th>
                <th>Response Time</th>
                <th>Last Checked</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {apis.map((item) => {
                const isChecking = checkingIds.includes(item._id);
                const isDeleting = deletingIds.includes(item._id);

                return (
                  <tr key={item._id}>
                    <td>
                      <Link
                        to={`/apis/${item._id}`}
                        className="api-name-link d-block"
                      >
                        {item.name}
                      </Link>
                      <div className="api-url-text mono-text" title={item.url}>
                        {item.url}
                      </div>
                    </td>

                    <td>
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="mono-text">
                      {item.lastStatusCode ? item.lastStatusCode : '—'}
                    </td>

                    <td className="mono-text">
                      {typeof item.lastResponseTime === 'number'
                        ? `${item.lastResponseTime} ms`
                        : '—'}
                    </td>

                    <td className="text-muted-saas small">
                      {formatTime(item.lastCheckedAt)}
                    </td>

                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn-outline-saas"
                          onClick={() => onManualCheck(item._id)}
                          disabled={isChecking || isDeleting}
                          title="Run Manual Check"
                        >
                          {isChecking ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <i className="bi bi-arrow-clockwise" />
                          )}
                          <span>Check</span>
                        </button>

                        <Link
                          to={`/apis/${item._id}`}
                          className="btn-outline-saas"
                          title="View Detailed Monitoring Results"
                        >
                          <i className="bi bi-bar-chart-line" />
                          <span className="d-none d-xl-inline">Details</span>
                        </Link>

                        <button
                          type="button"
                          className="btn-danger-outline"
                          onClick={() => onDeleteApi(item._id, item.name)}
                          disabled={isChecking || isDeleting}
                          title="Delete API"
                        >
                          {isDeleting ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <i className="bi bi-trash3" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ApiTable;

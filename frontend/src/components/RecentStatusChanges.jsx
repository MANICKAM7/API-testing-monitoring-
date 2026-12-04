import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

const RecentStatusChanges = ({ changes }) => {
  return (
    <div className="app-card h-100">
      <div className="section-header">
        <h2 className="section-title">Recent Status Changes</h2>
      </div>

      {!changes || changes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <i className="bi bi-clock-history" />
          </div>
          <p className="mb-1 fw-semibold">No status changes yet</p>
          <p className="small mb-0">
            Status-change events appear here whenever an API transitions between SUCCESS and FAILURE.
          </p>
        </div>
      ) : (
        <div className="changes-list">
          {changes.map((entry) => (
            <div className="change-item" key={entry._id}>
              <div className="change-item-top">
                {entry.api?._id ? (
                  <Link
                    to={`/apis/${entry.api._id}`}
                    className="change-api-name"
                  >
                    {entry.api.name}
                  </Link>
                ) : (
                  <span className="change-api-name">Deleted API</span>
                )}
                <StatusBadge status={entry.status} />
              </div>

              <div className="change-meta">
                <span>
                  {entry.previousStatus === 'INITIAL'
                    ? 'Initial check'
                    : `${entry.previousStatus} → ${entry.status}`}
                  {entry.statusCode ? ` (HTTP ${entry.statusCode})` : ''}
                </span>
                <span className="mono-text">{entry.responseTime} ms</span>
              </div>

              <div className="change-meta">
                <span>{new Date(entry.checkedAt).toLocaleString()}</span>
                <span>{entry.result}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentStatusChanges;

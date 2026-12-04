const StatusBadge = ({ status }) => {
  const normalized = (status || 'PENDING').toUpperCase();

  let badgeClass = 'status-badge-pending';
  if (normalized === 'UP' || normalized === 'SUCCESS') {
    badgeClass = 'status-badge-up';
  } else if (normalized === 'DOWN' || normalized === 'FAILURE') {
    badgeClass = 'status-badge-down';
  }

  return (
    <span className={`status-badge ${badgeClass}`}>
      <span className="status-dot" />
      {normalized}
    </span>
  );
};

export default StatusBadge;

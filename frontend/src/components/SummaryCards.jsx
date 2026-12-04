const SummaryCards = ({ stats }) => {
  const cards = [
    {
      label: 'Total APIs',
      value: stats?.totalApis ?? 0,
      icon: 'bi-layers',
      iconClass: 'summary-icon-blue',
    },
    {
      label: 'SUCCESS APIs',
      value: stats?.successApis ?? 0,
      icon: 'bi-check-circle',
      iconClass: 'summary-icon-green',
    },
    {
      label: 'FAILURE APIs',
      value: stats?.failureApis ?? 0,
      icon: 'bi-exclamation-triangle',
      iconClass: 'summary-icon-red',
    },
    {
      label: 'Avg Response Time',
      value: `${stats?.avgResponseTime ?? 0} ms`,
      icon: 'bi-speedometer2',
      iconClass: 'summary-icon-amber',
    },
  ];

  return (
    <div className="row g-3 mb-4">
      {cards.map((card) => (
        <div className="col-sm-6 col-xl-3" key={card.label}>
          <div className="summary-card">
            <div>
              <div className="summary-label">{card.label}</div>
              <div className="summary-value">{card.value}</div>
            </div>
            <div className={`summary-icon ${card.iconClass}`}>
              <i className={`bi ${card.icon}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SummaryCards;

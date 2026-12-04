import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import TopNavbar from '../components/TopNavbar';
import SummaryCards from '../components/SummaryCards';
import ApiTable from '../components/ApiTable';
import RecentStatusChanges from '../components/RecentStatusChanges';
import AddApiModal from '../components/AddApiModal';

const Dashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState({
    totalApis: 0,
    successApis: 0,
    failureApis: 0,
    avgResponseTime: 0,
  });
  const [recentChanges, setRecentChanges] = useState([]);
  const [apis, setApis] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [checkingIds, setCheckingIds] = useState([]);
  const [deletingIds, setDeletingIds] = useState([]);

  const fetchDashboardAndApis = useCallback(async () => {
    try {
      setError('');
      const [dashboardRes, apisRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/apis', {
          params: {
            search: searchQuery,
            status: statusFilter,
          },
        }),
      ]);

      setStats(dashboardRes.data.stats);
      setRecentChanges(dashboardRes.data.recentChanges);
      setApis(apisRes.data.apis);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    fetchDashboardAndApis();
  }, [fetchDashboardAndApis]);

  const handleManualCheck = async (apiId) => {
    setCheckingIds((prev) => [...prev, apiId]);
    try {
      await api.post(`/apis/${apiId}/check`);
      await fetchDashboardAndApis();
    } catch (err) {
      setError(err.response?.data?.message || 'Manual check failed.');
    } finally {
      setCheckingIds((prev) => prev.filter((id) => id !== apiId));
    }
  };

  const handleDeleteApi = async (apiId, apiName) => {
    const confirmed = window.confirm(
      `Delete "${apiName}" and all its monitoring history?`
    );
    if (!confirmed) return;

    setDeletingIds((prev) => [...prev, apiId]);
    try {
      await api.delete(`/apis/${apiId}`);
      await fetchDashboardAndApis();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete API.');
    } finally {
      setDeletingIds((prev) => prev.filter((id) => id !== apiId));
    }
  };

  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-main">
        <TopNavbar title="Dashboard" />

        <main className="dashboard-content">
          <div className="welcome-banner">
            <div>
              <h2 className="welcome-title">
                Welcome back, {user?.name || 'Developer'}
              </h2>
              <p className="welcome-subtitle">
                Monitor API availability, response times, and status transitions in real time.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary-saas"
              onClick={() => setIsAddModalOpen(true)}
            >
              <i className="bi bi-plus-lg" />
              <span>Add API</span>
            </button>
          </div>

          {error && (
            <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
              {error}
            </div>
          )}

          <SummaryCards stats={stats} />

          {loading ? (
            <div className="app-card p-5 text-center text-muted-saas">
              <div className="spinner-border text-primary me-2" role="status" />
              <span>Loading monitoring data...</span>
            </div>
          ) : (
            <div className="row g-4">
              <div className="col-lg-8">
                <ApiTable
                  apis={apis}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  onManualCheck={handleManualCheck}
                  onDeleteApi={handleDeleteApi}
                  checkingIds={checkingIds}
                  deletingIds={deletingIds}
                />
              </div>

              <div className="col-lg-4">
                <RecentStatusChanges changes={recentChanges} />
              </div>
            </div>
          )}
        </main>
      </div>

      <AddApiModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onApiAdded={fetchDashboardAndApis}
      />
    </div>
  );
};

export default Dashboard;

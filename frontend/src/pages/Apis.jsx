import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import TopNavbar from '../components/TopNavbar';
import ApiTable from '../components/ApiTable';
import AddApiModal from '../components/AddApiModal';

const Apis = () => {
  const [apis, setApis] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [checkingIds, setCheckingIds] = useState([]);
  const [deletingIds, setDeletingIds] = useState([]);

  const fetchApis = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get('/apis', {
        params: {
          search: searchQuery,
          status: statusFilter,
        },
      });
      setApis(data.apis);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load APIs.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    fetchApis();
  }, [fetchApis]);

  const handleManualCheck = async (apiId) => {
    setCheckingIds((prev) => [...prev, apiId]);
    try {
      await api.post(`/apis/${apiId}/check`);
      await fetchApis();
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
      await fetchApis();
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
        <TopNavbar title="API Monitors" />

        <main className="dashboard-content">
          <div className="welcome-banner">
            <div>
              <h2 className="welcome-title">API Monitors</h2>
              <p className="welcome-subtitle">
                Add, inspect, manually check, and manage all your monitored endpoints.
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

          {loading ? (
            <div className="app-card p-5 text-center text-muted-saas">
              <div className="spinner-border text-primary me-2" role="status" />
              <span>Loading APIs...</span>
            </div>
          ) : (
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
          )}
        </main>
      </div>

      <AddApiModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onApiAdded={fetchApis}
      />
    </div>
  );
};

export default Apis;

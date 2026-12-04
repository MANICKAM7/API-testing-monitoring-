import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="auth-page">
      <div className="auth-card text-center">
        <h1 className="display-5 fw-bold mb-2">404</h1>
        <p className="text-muted-saas mb-4">
          The page you are looking for does not exist.
        </p>
        <Link to="/dashboard" className="btn-primary-saas">
          <i className="bi bi-arrow-left" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;

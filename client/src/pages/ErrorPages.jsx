import { Link } from 'react-router-dom';

const Page = ({ code, title, text }) => (
  <div className="text-center py-5">
    <h1 className="display-3">{code}</h1>
    <h2 className="h4">{title}</h2>
    <p className="text-body-secondary">{text}</p>
    <Link to="/" className="btn btn-primary">Go to dashboard</Link>
  </div>
);

export const NotFound = () => <Page code="404" title="Page not found" text="The page you are looking for does not exist or was moved." />;
export const Forbidden = () => <Page code="403" title="Permission denied" text="Your account does not have access to this page." />;

import { Link } from "react-router-dom";
import { EmptyState } from "../components/ui";

export default function NotFound() {
  return (
    <div className="container page">
      <EmptyState
        icon={<span className="big-404">404</span>}
        title="This page went missing"
        text="The page you're looking for doesn't exist or has moved."
        action={<Link to="/" className="btn btn-primary">Back to home</Link>}
      />
    </div>
  );
}

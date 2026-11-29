import useEscape from "../../hooks/useEscape";
import "./ReportModal.css";

// A scrolling panel over the page. Escape or a click outside closes it
export default function ReportModal({ title, onClose, children }) {
  useEscape(true, onClose);

  return (
    <div className="report-backdrop" onClick={onClose}>
      <div className="report-modal" role="dialog" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="report-header">
          <span className="report-title">{title}</span>
          <button type="button" className="report-close" onClick={onClose}>Close</button>
        </div>
        <div className="report-body">{children}</div>
      </div>
    </div>
  );
}

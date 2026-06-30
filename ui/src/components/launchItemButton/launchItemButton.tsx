import React, { useEffect, useState } from 'react';

/**
 * Props received from the core UI's `launchItemComponent` extension point.
 * The Report Portal core UI passes `item={value}` where `value` is the launch
 * entity object with id, name, status, number, startTime, and other
 * properties exposed by the launches page.
 */
interface LaunchItemButtonProps {
  item: {
    id: string;
    name: string;
    status: string;
    number: number;
    startTime: string;
    [key: string]: unknown;
  };
  // The core UI also spreads extensionImportProps (shared components/utils)
  // and any other componentProps; tolerate unknown extra props.
  [key: string]: unknown;
}

type File = {
  contentType: string;
  logId: string;
  message: string;
  fileUrl: string;
};
/**
 * `LaunchItemButton` component.
 *
 * Renders an "LLM Analysis" button under each launch item on the Report Portal
 * launches page. When clicked, it prints the launch `item` data to the browser
 * console. This is the first iteration of the LLM Analysis button — future
 * versions will query a remote LLM.
 *
 * Loaded by the core UI via Webpack Module Federation: the core UI resolves
 * `window["llmanalysis"].get("./LaunchItemButton")` and renders the default
 * export with `React.lazy`.
 */
const LaunchItemButton: React.FC<LaunchItemButtonProps> = (props) => {
  const { item } = props;
  const [attachments, setAttachments] = useState([]);

  // Destructure the launch details from ReportPortal's hook injection
  const { id: launchId } = item;

  const getProjectName = () => {
    // Matches the string right after '/ui/#' up until the next forward slash
    const match = window.location.hash.match(/^#([^/]+)/);

    // Returns 'superadmin_personal' (or whatever the active project is)
    return match ? match[1] : 'superadmin_personal'; // fallback to default if parsing fails
  };

  const projectName = getProjectName();

  useEffect(() => {
    const fetchLaunchAttachments = async () => {
      try {
        const tokenItem = localStorage.getItem('token') || sessionStorage.getItem('token');
        const headers = {
          Authorization: '',
        };

        if (tokenItem) {
          // Handle if it's stored as a pure string or a JSON object
          const token = tokenItem.startsWith('{') ? JSON.parse(tokenItem).value : tokenItem;
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(
          `/api/v1/${projectName}/log?filter.eq.launch=${launchId}&page.size=300`,
          { headers }
        );

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        // Query the global log endpoint filtering by this specific launch ID

        type Log = {
          id: String;
          message: String;
          binaryContent: {
            contentType: String;
            id: String;
            binaryItemId: String;
            thumbnailId: String;
          };
        };
        // Map out the binary entries
        const logsWithFiles = data.content
          .filter(
            (log: Log) =>
              log.binaryContent && (log.binaryContent.id || log.binaryContent.binaryItemId)
          )
          .map((log: Log) => {
            // Handle either 'id' or 'binaryItemId' depending on what the API returned
            const fileId = log.binaryContent.id || log.binaryContent.binaryItemId;

            return {
              logId: log.id,
              message: log.message,
              contentType: log.binaryContent.contentType,
              fileUrl: `/api/v1/data/${projectName}/${fileId}`,
            };
          });

        setAttachments(logsWithFiles);
      } catch (error) {
        console.error('Failed to load launch attachments:', error);
      }
    };

    if (launchId) {
      fetchLaunchAttachments();
    }
  }, [launchId, projectName]);

  /* const handleClick = () => {
    console.log(props);
    // eslint-disable-next-line no-console
    console.log('Launch data:', item);
    console.log(window.location.host);
  }; */

  const getFileInfo = (contentType: string) => {
    switch (contentType) {
      case 'application/x-gtar':
        return { extension: '.tar', label: '📦 TAR Archive', color: '#ff9800' };
      case 'application/gzip':
        return { extension: '.gz', label: '🗜️ GZIP Archive', color: '#2196f3' };
      case 'text/plain':
        return { extension: '.txt', label: '📄 Plain Text Log', color: '#4caf50' };
      default:
        return { extension: '', label: '📎 Attachment', color: '#607d8b' };
    }
  };

  const handleDownload = async (
    e: React.MouseEvent<HTMLAnchorElement>,
    fileUrl: string,
    filename: string
  ) => {
    e.preventDefault(); // Stop the browser from opening the raw href link directly

    try {
      // 1. Grab the active bearer token from storage
      const tokenItem = localStorage.getItem('token') || sessionStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (tokenItem) {
        const token = tokenItem.startsWith('{') ? JSON.parse(tokenItem).value : tokenItem;
        headers.Authorization = `Bearer ${token}`;
      }

      // 2. Fetch the file data securely with the token
      const response = await fetch(fileUrl, { headers });
      if (!response.ok) throw new Error(`Download failed with status: ${response.status}`);

      // 3. Convert the response stream into a temporary object blob URL
      const blob = await response.blob();
      const localBlobUrl = window.URL.createObjectURL(blob);

      // 4. Create a hidden link on the fly to force the system download window
      const tempLink = document.createElement('a');
      tempLink.href = localBlobUrl;
      tempLink.download = filename;
      document.body.appendChild(tempLink);
      tempLink.click();

      // 5. Cleanup the DOM and memory allocation
      document.body.removeChild(tempLink);
      window.URL.revokeObjectURL(localBlobUrl);
    } catch (error) {
      console.error('Authenticated attachment download failed:', error);
      alert('Could not download the file. Check your user permissions.');
    }
  };

  return (
    <div style={{ padding: '16px', fontFamily: 'sans-serif' }}>
      <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '8px' }}>
        Launch Log Attachments ({attachments.length})
      </h3>

      {attachments.length === 0 ? (
        <p style={{ color: '#666' }}>No file attachments found in this launch execution.</p>
      ) : (
        <ul style={{ listStyleType: 'none', padding: 0 }}>
          {attachments.map((file: File) => {
            const info = getFileInfo(file.contentType);
            // Deduce a nice filename using logId or step signature
            const filename = `log_${file.logId}_attachment${info.extension}`;

            return (
              <li
                key={file.logId}
                style={{
                  marginBottom: '12px',
                  padding: '12px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '4px',
                  backgroundColor: '#fafafa',
                }}
              >
                <div style={{ fontSize: '14px', color: '#333', marginBottom: '8px' }}>
                  <strong>Step Log:</strong> <em>{file.message}</em>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 'bold',
                      padding: '4px 8px',
                      borderRadius: '3px',
                      color: '#fff',
                      backgroundColor: info.color,
                    }}
                  >
                    {info.label}
                  </span>

                  <a
                    href={file.fileUrl}
                    onClick={(e) => handleDownload(e, file.fileUrl, filename)}
                    download={filename}
                    style={{
                      fontSize: '13px',
                      color: '#0066cc',
                      textDecoration: 'none',
                      fontWeight: '600',
                    }}
                    onMouseOver={(e) => {
                      (e.target as HTMLElement).style.textDecoration = 'underline';
                    }}
                    onFocus={(e) => {
                      (e.target as HTMLElement).style.textDecoration = 'underline';
                    }}
                    onMouseOut={(e) => {
                      (e.target as HTMLElement).style.textDecoration = 'none';
                    }}
                    onBlur={(e) => {
                      (e.target as HTMLElement).style.textDecoration = 'none';
                    }}
                  >
                    Download {filename}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );


};

export default LaunchItemButton;
export { LaunchItemButton };

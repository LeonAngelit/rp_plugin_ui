import React, { useEffect, useState } from 'react';

interface MyLaunchPluginComponentProps {
  item: {
    id: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

type Logfiles = {
  logId: string;
  message: string;
  contentType: string;
  fileUrl: string;
};

interface LaunchMeta {
  id: number;
  name: string;
  attachments?: Logfiles[] | null;
}

const MyLaunchPluginComponent: React.FC<MyLaunchPluginComponentProps> = ({ item }) => {
  const { id: launchId } = item;
  const [isMasterController, setIsMasterController] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [validLaunches, setValidLaunches] = useState<LaunchMeta[]>([]);

  const [totalCheckedCount, setTotalCheckedCount] = useState(0);

  const getProjectName = (): string => {
    const match = window.location.hash.match(/^#([^/]+)/);
    return match ? match[1] : 'superadmin_personal';
  };

  const fetchLaunchAttachments = async (
    projectName: string,
    targetLaunchId: string
  ): Promise<Logfiles[] | null> => {
    try {
      const tokenItem = localStorage.getItem('token') || sessionStorage.getItem('token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };

      if (tokenItem) {
        const token = tokenItem.startsWith('{') ? JSON.parse(tokenItem).value : tokenItem;
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(
        `/api/v1/${projectName}/log?filter.eq.launch=${targetLaunchId}&page.size=300`,
        { headers }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();

      type Log = {
        id: string;
        message: string;
        binaryContent?: {
          contentType: string;
          id: string;
          binaryItemId: string;
        };
      };

      if (!data.content) return null;

      const baseLogs = data.content
        .filter(
          (log: Log) =>
            log.binaryContent && (log.binaryContent.id || log.binaryContent.binaryItemId)
        )
        .map((log: Log) => {
          const fileId = log.binaryContent!.id || log.binaryContent!.binaryItemId;
          return {
            logId: log.id,
            message: log.message,
            contentType: log.binaryContent!.contentType,
            fileUrl: `/api/v1/data/${projectName}/${fileId}`,
            fileContent: '', // Placeholder for fetched file data
          };
        });

      // 👉 THE FIX: Map over the discovered plain text items and fetch their internal content streams!
      const logsWithContent = await Promise.all(
        baseLogs.map(async (logItem: any) => {
          if (logItem.contentType === 'text/plain') {
            try {
              const fileResponse = await fetch(logItem.fileUrl, { headers });
              if (fileResponse.ok) {
                const textData = await fileResponse.text();
                return { ...logItem, fileContent: textData.trim() };
              }
            } catch (err) {
              console.error(`Failed to pull file text stream from ${logItem.fileUrl}`, err);
            }
          }
          return logItem;
        })
      );

      return logsWithContent;
    } catch (error) {
      return null;
    }
  };

  useEffect(() => {
    const win = window as any;
    let isMaster = false;

    if (!win.rpAiCompareMounted) {
      win.rpAiCompareMounted = true;
      setIsMasterController(true);
      isMaster = true;
    }

    const processedCache = new Map<number, LaunchMeta>();

    const handleRealtimeValidation = async (): Promise<void> => {

      if (!isMaster) return;

      const checkedRows = document.querySelectorAll(
        '[class*="row-wrapper"] input:checked, tr:has(input:checked)'
      );
      setTotalCheckedCount(checkedRows.length);

      const currentSelectedLaunches: Array<{ id: number; name: string }> = [];

      checkedRows.forEach((row) => {
        const rowElement = row.closest('[data-id], tr, [class*="row-wrapper"]');
        if (rowElement) {
          const dataId = rowElement.getAttribute('data-id') || rowElement.id;
          const parsedId = parseInt(dataId, 10);

          if (!Number.isNaN(parsedId)) {
            const nameCell = rowElement.querySelector(
              '[class*="name-cell"], [class*="launchName"], a'
            );
            const launchName = nameCell?.textContent?.trim() || `Launch #${parsedId}`;
            currentSelectedLaunches.push({ id: parsedId, name: launchName });
          }
        }
      });

      const uniqueSelections = currentSelectedLaunches.filter(
        (v, i, a) => a.findIndex((t) => t.id === v.id) === i
      );
      const projectName = getProjectName();

      const evaluatedLaunches = await Promise.all(
        uniqueSelections.map(async (launch) => {
          if (processedCache.has(launch.id)) {
            return processedCache.get(launch.id)!;
          }

          const attachments = await fetchLaunchAttachments(projectName, String(launch.id));
          const updatedMeta: LaunchMeta = { ...launch, attachments };
          processedCache.set(launch.id, updatedMeta);
          return updatedMeta;
        })
      );

      const validSelections = evaluatedLaunches.filter((launch) => {
        if (!launch.attachments) return false;
        return launch.attachments.some((att) => att.contentType === 'text/plain');
      });

      setValidLaunches(validSelections);
    };


    if (isMaster) {
      handleRealtimeValidation();
      document.addEventListener('click', () => {
        handleRealtimeValidation();
      });
    }

    return () => {
      if (isMaster) {
        win.rpAiCompareMounted = false;
        document.removeEventListener('click', () => {
          handleRealtimeValidation();
        });
      }
    };
  }, []);

  const handleLaunchModalCompare = (): void => {
    if (isMasterController) {
      if (isProcessing) return;
      setIsProcessing(true);

      console.log(validLaunches);


      const event = new CustomEvent('open-plugin-modal-global', {
        detail: {
          launches: validLaunches,
          message: 'Context payloads compiled real-time.',
        },
      });
      window.dispatchEvent(event);
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ display: 'inline-block', marginTop: '4px' }}>
      <button
        type="button"
        onClick={(): void => {
          window.dispatchEvent(new CustomEvent(`open-modal-${launchId}`));
        }}
        style={{
          border: 'none',
          background: 'transparent',
          color: '#1A9CB0',
          cursor: 'pointer',
          fontSize: '12px',
          fontWeight: 'bold',
          padding: 0,
        }}
      >
        🤖 AI Insight
      </button>

      { }
      {isMasterController &&
        validLaunches.length >= 2 &&
        totalCheckedCount === validLaunches.length && (
          <button
            type="button"
            onClick={handleLaunchModalCompare}
            disabled={isProcessing}
            style={{
              position: 'fixed',
              bottom: '30px',
              right: '30px',
              zIndex: 4000,
              backgroundColor: '#1A9CB0',
              color: '#fff',
              border: 'none',
              borderRadius: '50px',
              padding: '14px 24px',
              fontSize: '14px',
              fontWeight: 'bold',
              boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              animation: 'fadeIn 0.2s ease-in-out',
            }}
          >
            <span>📊</span>
            AI Compare Selected ({validLaunches.length})
          </button>
        )}
    </div>
  );
};
export default MyLaunchPluginComponent;
export { MyLaunchPluginComponent };

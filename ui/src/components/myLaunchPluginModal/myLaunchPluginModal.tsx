import React, { useEffect, useRef, useState } from 'react';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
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
  attachments?: Logfiles[] | null; // Store resolved base64 images/logs or attachment URLs here
}

interface MyLaunchPluginModalProps {
  item: { id: number; name: string;[key: string]: unknown };
  [key: string]: unknown;
}

const MyLaunchPluginModal: React.FC<MyLaunchPluginModalProps> = ({ item }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Upgrade state from raw IDs to structured launch objects
  const [activeLaunches, setActiveLaunches] = useState<LaunchMeta[]>([]);

  const { id: singleLaunchId, name: singleLaunchName } = item;
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const getProjectName = (): string => {
    const match = window.location.hash.match(/^#([^/]+)/);
    return match ? match[1] : 'superadmin_personal';
  };

  const getToken = (): string => {
    const tokenItem = localStorage.getItem('token') || sessionStorage.getItem('token');
    const token = tokenItem?.startsWith('{') ? JSON.parse(tokenItem).value : tokenItem;
    return token;
  };

  const getIntegrationId = async (): Promise<number> => {
    const response = await fetch(`/api/v1/integration/global/all/llmanalysis`, {
      method: 'GET', // 💡 THE FIX: ReportPortal routes custom commands via PUT requests
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}` || '',
      },
    });

    if (!response.ok) throw new Error(`Server returned error code: ${response.status}`);
    const data = await response.json();
    console.log(data);
    return data[0].id as number;
  };

  useEffect(() => {
    const win = window as any;

    // Check if THIS specific modal instance belongs to the active master controller row
    // We can verify this by checking if this instance's useEffect closure execution
    // runs while the global flag is initialized.
    const isMasterModalInstance = win.rpAiCompareMounted && !win.rpMasterModalAssigned;
    if (isMasterModalInstance) {
      win.rpMasterModalAssigned = true;
    }

    // Channel A: Single Row Trigger (Stays unchanged)
    const handleSingleOpen = async (): Promise<void> => {
      setIsOpen(true);
      const initialLaunch: LaunchMeta[] = [
        { id: singleLaunchId, name: singleLaunchName || `Launch #${singleLaunchId}` },
      ];
      setActiveLaunches(initialLaunch);
      setMessages([
        {
          id: 'welcome-single',
          sender: 'ai',
          text: `Hello! Let's analyze execution context metadata for "${initialLaunch[0].name}". Processing attachments...`,
          timestamp: new Date(),
        },
      ]);
    };

    // Channel B: Global Comparison Selection Trigger
    const handleGlobalOpen = (e: Event): void => {
      if (!isMasterModalInstance) return;

      const customEvent = e as CustomEvent<{ launches: LaunchMeta[] }>;
      const { launches } = customEvent.detail;

      setIsOpen(true);
      setActiveLaunches(launches);

      setMessages([
        {
          id: 'welcome-global',
          sender: 'ai',
          text: `🤖 Multi-Launch Comparison Mode initialized for ${launches.length} items.\nReady to forward matrix context down to Azure Foundry!`,
          timestamp: new Date(),
        },
      ]);

      try {
        const textSnippets = launches.map((launch) => {
          // Find the text/plain log object
          const textAttachment = (launch.attachments as any[])?.find(
            (att) => att.contentType === 'text/plain'
          );

          // 👉 USE THE DETAILED CONTENT: Prefer the deep file content, fallback to row message text
          return textAttachment && textAttachment.fileContent
            ? textAttachment.fileContent
            : textAttachment?.message || launch.name;
        });

        const presetPrompt = `Compare the results for this two test executions:\n\nExecution 1:\n${textSnippets[0] || 'No log data'
          }\n\nExecution 2:\n${textSnippets[1] || 'No log data'}`;

        setInputValue(presetPrompt);
      } catch (err) {
        console.error('Failed to compile prompt template matrix:', err);
      }
    };

    const handleGlobalCloseSignal = (): void => {
      setIsOpen(false);
    };

    window.addEventListener(`open-modal-${singleLaunchId}`, handleSingleOpen);
    window.addEventListener('open-plugin-modal-global', handleGlobalOpen);
    window.addEventListener('close-plugin-modal-global-sync', handleGlobalCloseSignal);

    return () => {
      window.removeEventListener(`open-modal-${singleLaunchId}`, handleSingleOpen);
      window.removeEventListener('open-plugin-modal-global', handleGlobalOpen);
      window.removeEventListener('close-plugin-modal-global-sync', handleGlobalCloseSignal);

      if (isMasterModalInstance) {
        win.rpMasterModalAssigned = false;
      }
    };
  }, [singleLaunchId, singleLaunchName, isOpen]);

  useEffect(() => {
    if (messagesEndRef.current) messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleClose = (): void => {
    window.dispatchEvent(new CustomEvent('close-plugin-modal-global-sync'));
  };

  const handleSendMessage = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue.trim();
    setInputValue('');

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender: 'user', text: userText, timestamp: new Date() },
    ]);
    setIsLoading(true);

    try {

      const integrationId = await getIntegrationId();
      const response = await fetch(
        `/api/v1/integration/${getProjectName()}/${integrationId}/chat`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}` || '',
          },
          body: JSON.stringify({
            launches: activeLaunches,
            prompt: userText,
          }),
        }
      );

      if (!response.ok) throw new Error(`Server returned error code: ${response.status}`);
      const data = await response.json();

      setMessages((prev) => [
        ...prev,
        { id: `ai-${Date.now()}`, sender: 'ai', text: data.reply, timestamp: new Date() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: '⚠️ Failed to transmit full context payloads.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      id="rp-ai-chatbot-modal-root"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        opacity: 20,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 5000,
      }}
    >
      <div
        style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          width: '580px',
          height: '620px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Header Block */}
        <div
          style={{
            padding: '16px',
            backgroundColor: '#fafafa',
            borderBottom: '1px solid #e8e8e8',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '15px', color: '#1A9CB0' }}>
              {activeLaunches.length > 1
                ? `📊 Comparing ${activeLaunches.length} Test Runs`
                : `🤖 Chat — ${activeLaunches[0]?.name}`}
            </h3>
            {/* Tiny badges to visually verify attached payload items */}
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
              {activeLaunches.map((l) => (
                <span
                  key={l.id}
                  style={{
                    fontSize: '10px',
                    backgroundColor: '#eefbfe',
                    color: '#1A9CB0',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    border: '1px solid #bcecf4',
                  }}
                >
                  {l.name} ({l.attachments?.length || 0} 📎)
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: '20px',
              color: '#999',
            }}
          >
            ×
          </button>
        </div>

        { }
        <div
          style={{
            flex: 1,
            padding: '16px',
            overflowY: 'auto',
            backgroundColor: '#fdfdfd',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              <div
                style={{
                  maxWidth: '85%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  lineHeight: '1.4',
                  backgroundColor: msg.sender === 'user' ? '#1A9CB0' : '#f0f0f0',
                  color: msg.sender === 'user' ? '#fff' : '#333',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div style={{ fontStyle: 'italic', color: '#666', fontSize: '13px' }}>
              Azure AI Foundry evaluates logs...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        { }
        <form
          onSubmit={handleSendMessage}
          style={{
            padding: '12px 16px',
            borderTop: '1px solid #e8e8e8',
            backgroundColor: '#fafafa',
            display: 'flex',
            gap: '10px',
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Compare trace details or asset arrays..."
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '4px',
              border: '1px solid #d9d9d9',
              fontSize: '14px',
            }}
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            style={{
              padding: '0 16px',
              backgroundColor: '#1A9CB0',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
export default MyLaunchPluginModal;
export { MyLaunchPluginModal };

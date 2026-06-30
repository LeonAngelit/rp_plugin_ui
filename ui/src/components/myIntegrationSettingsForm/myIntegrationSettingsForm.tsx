import React, { useEffect, useState } from 'react';

interface IntegrationSettingsProps {
  data?: {
    integrationParameters?: {
      azureEndpoint?: string;
      azureApiKey?: string;
      deploymentName?: string;
    };
  };
  onChange?: (parameters: Record<string, any>) => void;
}

const MyIntegrationSettingsView: React.FC<IntegrationSettingsProps> = ({ data = {}, onChange }) => {
  const [azureEndpoint, setAzureEndpoint] = useState('');
  const [azureApiKey, setAzureApiKey] = useState('');
  const [deploymentName, setDeploymentName] = useState('');

  useEffect(() => {
    if (data?.integrationParameters) {
      setAzureEndpoint(data.integrationParameters.azureEndpoint || '');
      setAzureApiKey(data.integrationParameters.azureApiKey || '');
      setDeploymentName(data.integrationParameters.deploymentName || '');
    }
  }, [data]);

  const handleFieldChange = (field: string, value: string) => {
    const nextPayload = {
      azureEndpoint: field === 'azureEndpoint' ? value.trim() : azureEndpoint.trim(),
      azureApiKey: field === 'azureApiKey' ? value.trim() : azureApiKey.trim(),
      deploymentName: field === 'deploymentName' ? value.trim() : deploymentName.trim(),
    };

    if (typeof onChange === 'function') {
      onChange(nextPayload);
    }
  };

  return (
    <div
      style={{
        fontFamily: 'sans-serif',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {/* Endpoint URL */}
      <div>
        <label
          htmlFor="settings-azure-endpoint"
          style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 'bold',
            marginBottom: '6px',
            color: '#333',
          }}
        >
          Azure AI Foundry Endpoint URL
        </label>
        <input
          id="settings-azure-endpoint"
          type="text"
          value={azureEndpoint}
          placeholder="https://your-resource.services.ai.azure.com"
          onChange={(e) => {
            setAzureEndpoint(e.target.value);
            handleFieldChange('azureEndpoint', e.target.value);
          }}
          style={{
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
        />
      </div>

      {/* API Key Secret */}
      <div>
        <label
          htmlFor="settings-azure-api-key"
          style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 'bold',
            marginBottom: '6px',
            color: '#333',
          }}
        >
          Azure Api Key Secret
        </label>
        <input
          id="settings-azure-api-key"
          type="password"
          value={azureApiKey}
          placeholder="Enter your security token"
          onChange={(e) => {
            setAzureApiKey(e.target.value);
            handleFieldChange('azureApiKey', e.target.value);
          }}
          style={{
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
        />
      </div>

      {/* Model Deployment Identifier */}
      <div>
        <label
          htmlFor="settings-azure-deployment-name"
          style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 'bold',
            marginBottom: '6px',
            color: '#333',
          }}
        >
          Model Deployment Identifier
        </label>
        <input
          id="settings-azure-deployment-name"
          type="text"
          value={deploymentName}
          placeholder="gpt-4o"
          onChange={(e) => {
            setDeploymentName(e.target.value);
            handleFieldChange('deploymentName', e.target.value);
          }}
          style={{
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
        />
      </div>
    </div>
  );
};

MyIntegrationSettingsView.defaultProps = {
  data: {},
  onChange: () => { },
};

export default MyIntegrationSettingsView;
export { MyIntegrationSettingsView };

// Using Redux Form's Field component which ReportPortal natively supports
import React from 'react';
import { Field } from 'redux-form';

const MyIntegrationFormFields: React.FC = () => (
  <div
    style={{
      fontFamily: 'sans-serif',
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}
  >
    <div>
      <label
        htmlFor="azure-endpoint-input"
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
      { }
      <Field
        name="integrationParameters.azureEndpoint"
        component="input"
        type="text"
        id="azure-endpoint-input"
        placeholder="https://your-resource.services.ai.azure.com"
        style={{
          width: '100%',
          padding: '8px',
          boxSizing: 'border-box',
          border: '1px solid #ccc',
          borderRadius: '4px',
        }}
      />
    </div>

    <div>
      <label
        htmlFor="azure-api-key-input"
        style={{
          display: 'block',
          fontSize: '13px',
          fontWeight: 'bold',
          marginBottom: '6px',
          color: '#333',
        }}
      >
        Azure Api Key Secret
        <Field
          name="integrationParameters.azureApiKey"
          component="input"
          type="password"
          id="azure-api-key-input"
          placeholder="Enter your security token"
          style={{
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
            border: '1px solid #ccc',
            borderRadius: '4px',
            marginTop: '6px',
          }}
        />
      </label>
    </div>

    <div>
      <label
        htmlFor="azure-deployment-name-input"
        style={{
          display: 'block',
          fontSize: '13px',
          fontWeight: 'bold',
          marginBottom: '6px',
          color: '#333',
        }}
      >
        Model Deployment Identifier
        <Field
          name="integrationParameters.deploymentName"
          component="input"
          type="text"
          id="azure-deployment-name-input"
          placeholder="gpt-4o"
          style={{
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
            border: '1px solid #ccc',
            borderRadius: '4px',
            marginTop: '6px',
          }}
        />
      </label>
    </div>
  </div>
);

export default MyIntegrationFormFields;
export { MyIntegrationFormFields };

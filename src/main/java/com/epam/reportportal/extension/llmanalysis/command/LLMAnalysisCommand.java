package com.epam.reportportal.extension.llmanalysis.command;

import com.epam.reportportal.extension.PluginCommand;
import com.epam.ta.reportportal.entity.integration.Integration;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class LLMAnalysisCommand implements PluginCommand<Map<String, Object>> {

    @Override
    public String getName() {
        return "chat";
    }

    @Override
    public Map<String, Object> executeCommand(Integration integration, Map<String, Object> params) {
        Map<String, Object> responseBody = new HashMap<>();

        try {
            if (integration == null || integration.getParams() == null || integration.getParams().getParams() == null) {
                throw new IllegalArgumentException("Integration profile parameter mapping is uninitialized.");
            }

            Map<String, Object> baseParams = integration.getParams().getParams();
            if (!baseParams.containsKey("integrationParameters")) {
                throw new IllegalArgumentException(
                        "integrationParameters block is missing from the integration profile.");
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> integrationParams = (Map<String, Object>) baseParams.get("integrationParameters");
            String azureEndpoint = (String) integrationParams.get("azureEndpoint");
            String azureApiKey = (String) integrationParams.get("azureApiKey");
            String deploymentName = (String) integrationParams.get("deploymentName");

            if (azureEndpoint == null || azureApiKey == null || deploymentName == null) {
                throw new IllegalArgumentException(
                        "Azure AI Foundry settings are missing in your integration profile.");
            }

            String prompt = (String) params.get("prompt");

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> launches = (List<Map<String, Object>>) params.get("launches");

            if (prompt == null || prompt.trim().isEmpty()) {
                throw new IllegalArgumentException("Prompt cannot be empty.");
            }

            StringBuilder contextBuilder = new StringBuilder();
            contextBuilder.append(
                    "You are an expert test automation AI assistant analyzing test runs inside ReportPortal.\n\n");

            if (launches != null && !launches.isEmpty()) {
                for (Map<String, Object> launch : launches) {
                    Integer id = (Integer) launch.get("id");
                    String name = (String) launch.get("name");

                    contextBuilder.append("--- START LAUNCH METADATA ---\n");
                    contextBuilder.append(String.format("Launch ID: %d\n", id));
                    contextBuilder.append(String.format("Launch Name: %s\n", name));
                    contextBuilder.append("Attached Log Content:\n");

                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> attachments = (List<Map<String, Object>>) launch.get("attachments");
                    if (attachments != null && !attachments.isEmpty()) {
                        for (Map<String, Object> att : attachments) {
                            String fileContent = (String) att.get("fileContent");
                            if (fileContent != null && !fileContent.trim().isEmpty()) {
                                contextBuilder.append(fileContent).append("\n");
                            }
                        }
                    }
                    contextBuilder.append("--- END LAUNCH METADATA ---\n\n");
                }
            }

            String fullyWrappedPrompt = contextBuilder.toString() + "\nUser Request:\n" + prompt;

            Map<String, Object> message = new HashMap<>();
            message.put("role", "user");
            message.put("content", fullyWrappedPrompt);

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("messages", Collections.singletonList(message));
            requestBody.put("model", deploymentName);

            HttpHeaders headers = new HttpHeaders();
            headers.set("api-key", azureApiKey); // Note: Some v1 endpoints use "Authorization: Bearer " + key instead
            headers.set("Content-Type", "application/json");

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            if (!azureEndpoint.startsWith("http://") && !azureEndpoint.startsWith("https://")) {
                azureEndpoint = "https://" + azureEndpoint;
            }

            String apiUrl = String.format("%s/openai/v1/chat/completions",
                    azureEndpoint.replaceAll("/+$", "")); // Strip trailing slash just in case
            RestTemplate restTemplate = new RestTemplate();
            ResponseEntity<Map> response = restTemplate.exchange(apiUrl, HttpMethod.POST, entity, Map.class);

            Map<String, Object> responseBodyMap = response.getBody();
            if (responseBodyMap == null || !responseBodyMap.containsKey("choices")) {
                throw new RuntimeException("Unexpected or empty response from Azure AI Foundry: " + responseBodyMap);
            }

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> choices = (List<Map<String, Object>>) responseBodyMap.get("choices");
            Map<String, Object> firstChoice = choices.get(0);

            @SuppressWarnings("unchecked")
            Map<String, Object> messageContent = (Map<String, Object>) firstChoice.get("message");

            String aiReply = (String) messageContent.get("content");

            responseBody.put("reply", aiReply);
            return responseBody;

        } catch (Exception e) {
            throw new RuntimeException("LLM Core Analysis Interruption: " + e.getMessage(), e);
        }
    }
}
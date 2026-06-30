package com.epam.reportportal.extension.llmanalysis;

import com.epam.reportportal.extension.CommonPluginCommand;
import com.epam.reportportal.extension.PluginCommand;
import com.epam.reportportal.extension.ReportPortalExtensionPoint;
import com.epam.reportportal.extension.llmanalysis.command.LLMAnalysisCommand;
import com.epam.reportportal.extension.llmanalysis.command.TestConnectionCommand;
import com.epam.reportportal.extension.llmanalysis.utils.MemoizingSupplier;
import com.epam.ta.reportportal.dao.LogRepository;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;
import org.pf4j.Extension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * LLM Analysis plugin extension point.
 * Implements ReportPortalExtensionPoint with a testConnection common command
 * and an integration command for analysis operations.
 *
 * @author Generated from template
 */
@Extension
@Service
public class LLMAnalysisExtension implements ReportPortalExtensionPoint {

  private final Supplier<Map<String, PluginCommand>> pluginCommandMapping = new MemoizingSupplier<>(
      this::getCommands);

  private final Supplier<Map<String, CommonPluginCommand<?>>> commonPluginCommandMapping = new MemoizingSupplier<>(
      this::getCommonCommands);

  @Autowired
  private LogRepository logRepository;

  @Override
  public Map<String, ?> getPluginParams() {
    Map<String, Object> params = new HashMap<>();
    params.put(ALLOWED_COMMANDS, new ArrayList<>(pluginCommandMapping.get().keySet()));
    params.put(COMMON_COMMANDS, new ArrayList<>(commonPluginCommandMapping.get().keySet()));
    return params;
  }

  @Override
  public CommonPluginCommand getCommonCommand(String commandName) {
    return commonPluginCommandMapping.get().get(commandName);
  }

  @Override
  public PluginCommand getIntegrationCommand(String commandName) {
    return pluginCommandMapping.get().get(commandName);
  }

  private Map<String, PluginCommand> getCommands() {
    HashMap<String, PluginCommand> pluginCommands = new HashMap<>();
    
    // Creates and names the integration command mapping automatically
    LLMAnalysisCommand llmAnalysisCommand = new LLMAnalysisCommand();
    pluginCommands.put(llmAnalysisCommand.getName(), llmAnalysisCommand);
    
    return pluginCommands;
  }

  private Map<String, CommonPluginCommand<?>> getCommonCommands() {
    HashMap<String, CommonPluginCommand<?>> pluginCommands = new HashMap<>();
    // testConnection command — returns true when executed
    pluginCommands.put("testConnection", new TestConnectionCommand());
    return pluginCommands;
  }
}

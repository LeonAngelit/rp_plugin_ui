package com.epam.reportportal.extension.llmanalysis;

import com.epam.reportportal.extension.CommonPluginCommand;
import com.epam.reportportal.extension.PluginCommand;
import com.epam.reportportal.extension.ReportPortalExtensionPoint;
import com.epam.reportportal.extension.event.PluginEvent;
import com.epam.reportportal.extension.llmanalysis.command.LLMAnalysisCommand;
import com.epam.reportportal.extension.llmanalysis.command.TestConnectionCommand;
import com.epam.reportportal.extension.llmanalysis.event.plugin.PluginEventHandlerFactory;
import com.epam.reportportal.extension.llmanalysis.event.plugin.PluginEventListener;
import com.epam.reportportal.extension.llmanalysis.utils.MemoizingSupplier;
import com.epam.ta.reportportal.dao.IntegrationRepository;
import com.epam.ta.reportportal.dao.IntegrationTypeRepository;
import com.epam.ta.reportportal.dao.LogRepository;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;
import jakarta.annotation.PostConstruct;
import org.pf4j.Extension;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ApplicationListener;
import org.springframework.context.event.ApplicationEventMulticaster;
import org.springframework.context.support.AbstractApplicationContext;
import org.springframework.stereotype.Service;

/**
 * Extension variant with event listener support for automatic integration creation.
 *
 * Implements {@link ReportPortalExtensionPoint} directly (self-contained, mirroring
 * the official plugin-template {@code *PluginExtensionWithListener}) so it registers
 * its own command maps. Only activate this class (uncomment {@code @Extension} and
 * {@code @Service}) if event handling is needed. By default,
 * {@link LLMAnalysisExtension} is the active extension to avoid conflicts — the two
 * are mutually exclusive alternatives.
 *
 * @author Andrei Piankouski
 */
// To activate: uncomment @Extension and @Service, and deactivate the same annotations
// on LLMAnalysisExtension (since the two are mutually exclusive alternatives).
//@Extension
//@Service
public class LLMAnalysisExtensionWithListener implements ReportPortalExtensionPoint, DisposableBean {
  private static final String PLUGIN_ID = "llmanalysis";

  private final Supplier<Map<String, PluginCommand>> pluginCommandMapping = new MemoizingSupplier<>(
      this::getCommands);

  private final Supplier<Map<String, CommonPluginCommand<?>>> commonPluginCommandMapping = new MemoizingSupplier<>(
      this::getCommonCommands);

  @Autowired
  private LogRepository logRepository;

  @Autowired
  private ApplicationContext applicationContext;

  private final Supplier<ApplicationListener<PluginEvent>> pluginLoadedListener;

  @Autowired
  private IntegrationTypeRepository integrationTypeRepository;

  @Autowired
  private IntegrationRepository integrationRepository;

  public LLMAnalysisExtensionWithListener() {
    pluginLoadedListener = new MemoizingSupplier<>(() -> new PluginEventListener(
        PLUGIN_ID,
        new PluginEventHandlerFactory(integrationTypeRepository, integrationRepository)
    ));
  }

  @PostConstruct
  public void createIntegration() {
    initListeners();
  }

  private void initListeners() {
    ApplicationEventMulticaster applicationEventMulticaster = applicationContext.getBean(
        AbstractApplicationContext.APPLICATION_EVENT_MULTICASTER_BEAN_NAME,
        ApplicationEventMulticaster.class
    );
    applicationEventMulticaster.addApplicationListener(pluginLoadedListener.get());
  }

  @Override
  public void destroy() {
    removeListeners();
  }

  private void removeListeners() {
    ApplicationEventMulticaster applicationEventMulticaster = applicationContext.getBean(
        AbstractApplicationContext.APPLICATION_EVENT_MULTICASTER_BEAN_NAME,
        ApplicationEventMulticaster.class
    );
    applicationEventMulticaster.removeApplicationListener(pluginLoadedListener.get());
  }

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
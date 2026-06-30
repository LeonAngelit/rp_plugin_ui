package com.epam.reportportal.extension.llmanalysis.command;

import com.epam.reportportal.extension.CommonPluginCommand;
import java.util.Map;

/**
 * Test connection command for the LLM Analysis plugin.
 * Returns true to indicate a successful connection test.
 */
public class TestConnectionCommand implements CommonPluginCommand<Boolean> {

  @Override
  public String getName() {
    return "testConnection";
  }

  @Override
  public Boolean executeCommand(Map<String, Object> params) {
    return true;
  }
}

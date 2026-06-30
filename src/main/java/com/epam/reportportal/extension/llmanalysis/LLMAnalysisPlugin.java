package com.epam.reportportal.extension.llmanalysis;

import org.pf4j.Plugin;
import org.pf4j.PluginWrapper;

/**
 * @author Andrei Piankouski
 */
public class LLMAnalysisPlugin extends Plugin {
    /**
     * Constructor to be used by plugin manager for plugin instantiation.
     * Your plugins have to provide constructor with this exact signature to
     * be successfully loaded by manager.
     *
     * @param wrapper - A wrapper over plugin instance.
     */
    public LLMAnalysisPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }
}

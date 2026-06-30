package com.epam.reportportal.extension.llmanalysis.event;

import com.epam.reportportal.extension.llmanalysis.event.handler.EventHandler;

/**
 * @author Andrei Piankouski
 */
public interface EventHandlerFactory<T> {

	EventHandler<T> getEventHandler(String key);
}

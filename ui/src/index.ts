declare global {
  interface Window {
    RP: {
      overrideExtension: (pluginConfig: {
        scope: string;
        extensions: Array<{
          name: string;
          title: string;
          type: string;
          moduleName: string;
        }>;
      }) => void;
    };
  }
}

// 2. Register your components with ReportPortal's UI framework
window.RP.overrideExtension({
  scope: 'llmanalysis',
  extensions: [
    {
      name: 'myLaunchPluginComponent',
      title: 'Example launch',
      type: 'uiExtension:launchItemComponent',
      moduleName: './myLaunchPluginComponent',
    },
    {
      name: 'myLaunchPluginModal',
      title: 'Example modal',
      type: 'uiExtension:launchItemComponent',
      moduleName: './myLaunchPluginModal',
    },
  ],
});
console.log('hola');
// 3. Explicit empty export statement to turn this file into a module and satisfy TS1208
export {};

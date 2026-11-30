export const pageTemplate = ` <div class="container">
    <header>
      <div class="logo">CodeEditor</div>
      <div class="controls">
        <div class="btn-group primary-group">
          <button id="run-btn" class="btn primary">Run</button>
        </div>
        <div class="btn-group">
          <button id="format-btn" class="btn">Format</button>
          <button id="ts-check-btn" class="btn">TS Check</button>
        </div>
        <div class="btn-group">
          <button id="download-btn" class="btn">Download</button>
          <button id="new-window-btn" class="btn">New Window</button>
          <button id="add-dependency-btn" class="btn">Dependencies</button>
        </div>
        <div class="btn-group">
          <div id="framework-select"></div>
          <div id="theme-select"></div>
          <button id="custom-theme-btn" class="btn" title="Custom Color">🎨</button>
          <div id="layout-select"></div>
          <div id="language-select"></div>
        </div>
      </div>
    </header>
    <main>
      <div id="editor-container" class="panel">
        <div class="tabs">
          <button id="html-tab" class="tab-btn active" data-tab="html">HTML</button>
          <button id="css-tab" class="tab-btn" data-tab="css">CSS</button>
          <button id="js-tab" class="tab-btn" data-tab="js">JavaScript</button>
        </div>
        <div id="html-editor" class="editor-pane active">
          <div id="html-loading" class="loading-overlay">
            <div class="loading-spinner"></div>
          </div>
        </div>
        <div id="css-editor" class="editor-pane">
          <div id="css-loading" class="loading-overlay">
            <div class="loading-spinner"></div>
          </div>
        </div>
        <div id="js-editor" class="editor-pane">
          <div id="js-loading" class="loading-overlay">
            <div class="loading-spinner"></div>
          </div>
        </div>
      </div>
      <div id="preview-container" class="panel">
        <iframe id="preview-frame"></iframe>
        <div id="dependency-manager" class="dependency-panel">
          <div class="dependency-header">
            <h3>Dependencies</h3>
            <button id="install-btn" class="btn">Install</button>
            <button id="close-dependency-btn" class="btn">Close</button>
          </div>
          <div class="dependency-content">
            <input type="text" id="dependency-input" placeholder="Package name (e.g. lodash-es@4.17.21)" />
            <div id="dependency-list"></div>
          </div>
          <div id="dependency-loading" class="loading-overlay">
            <div class="loading-spinner"></div>
          </div>
        </div>
      </div>
      <div id="global-loading" class="loading-overlay">
        <div class="loading-spinner"></div>
      </div>
    </main>
  </div>`;

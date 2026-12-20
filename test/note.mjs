export async function setupNote(page, isDesktopApp) {
  await page.route("https://obsidian.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<body></body>" })
  );
  await page.goto("https://obsidian.test/");
  await page.context().setOffline(true);

  await page.evaluate((isDesktopApp) => {
    HTMLElement.prototype.createEl = function (tag, options = {}) {
      const child = document.createElement(tag);
      child.textContent = options.text || "";
      child.className = options.cls || "";
      this.appendChild(child);
      return child;
    };
    HTMLElement.prototype.createDiv = function (options) {
      return this.createEl("div", options);
    };
    HTMLElement.prototype.addClass = function (...classes) {
      this.classList.add(...classes);
    };
    HTMLElement.prototype.setText = function (text) {
      this.textContent = text;
    };
    HTMLElement.prototype.empty = function () {
      this.replaceChildren();
    };

    window.module = { exports: {} };
    window.notices = [];
    window.require = (name) => {
      if (name !== "obsidian") throw new Error(`Unexpected module ${name}`);
      return {
        Platform: { isDesktopApp },
        addIcon() {},
        Notice: class {
          constructor(message) {
            window.notices.push(message);
          }
        },
        Plugin: class {
          async loadData() {
            return null;
          }
          addSettingTab() {}
          registerMarkdownCodeBlockProcessor(_name, callback) {
            this.draw = callback;
          }
          addCommand(command) {
            this.command = command;
          }
        },
        Modal: class {
          open() {
            this.modalEl = document.body.createEl("dialog", { cls: "modal" });
            this.titleEl = this.modalEl.createEl("h2");
            this.contentEl = this.modalEl.createDiv({ cls: "modal-content" });
            this.modalEl.oncancel = () => this.close();
            this.modalEl.showModal();
            this.onOpen();
          }
          close() {
            this.onClose();
            this.modalEl.remove();
          }
        },
        PluginSettingTab: class {},
        MarkdownRenderChild: class {
          constructor(el) {
            this.containerEl = el;
          }
        },
        ButtonComponent: class {
          constructor(el) {
            this.buttonEl = el.createEl("button");
          }
          setClass() {
            return this;
          }
          setDisabled(disabled) {
            this.buttonEl.disabled = disabled;
            return this;
          }
          setButtonText(text) {
            this.buttonEl.textContent = text;
            return this;
          }
          setTooltip(label) {
            this.buttonEl.setAttribute("title", label);
            return this;
          }
          setIcon() {
            const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            icon.classList.add("svg-icon");
            icon.setAttribute("aria-hidden", "true");
            this.buttonEl.appendChild(icon);
            return this;
          }
          onClick(handler) {
            this.buttonEl.onclick = handler;
            return this;
          }
        },
      };
    };
  }, isDesktopApp);
  await page.addScriptTag({ path: "main.js" });
}

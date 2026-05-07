import {Plugin, TFile, Notice, Modal, Setting, App} from 'obsidian';
import {DEFAULT_SETTINGS, MyPluginSettings, SampleSettingTab} from "./settings";

export default class QuickAddMetadataPlugin extends Plugin {
	settings: MyPluginSettings;

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new SampleSettingTab(this.app, this));
		this.registerPresets();
		this.registerContextMenu();
	}

	registerContextMenu() {
		this.registerEvent(
			this.app.workspace.on('file-menu', (menu, file) => {
				if (file instanceof TFile && file.extension === 'md') {
					for (const preset of this.settings.presets) {
						if (preset.commandName && preset.fieldName) {
							menu.addItem((item) => {
								item
									.setTitle("Add Metadata: " +preset.commandName)
									.setIcon('plus-circle')
									.onClick(() => {
										this.addMetadata(file, preset.fieldName, preset.fieldValue);
									});
							});
						}
					}
				}
			})
		);
	}

	registerPresets() {
		for (const preset of this.settings.presets) {
			if (preset.commandName && preset.fieldName) {
				this.addCommand({
					id: `quick-add-${preset.id}`,
					name: preset.commandName,
					checkCallback: (checking: boolean) => {
						const activeFile = this.app.workspace.getActiveFile();
						if (activeFile) {
							if (!checking) {
								this.addMetadata(activeFile, preset.fieldName, preset.fieldValue);
							}
							return true;
						}
						return false;
					}
				});
			}
		}
	}

	async addMetadata(file: TFile, fieldName: string, fieldValue: string) {
		const cache = this.app.metadataCache.getFileCache(file);
		const frontmatter = cache?.frontmatter;
		
		const fieldExists = frontmatter && frontmatter[fieldName] !== undefined;

		if (fieldExists) {
			if (!this.settings.overwriteExisting) {
				const frag = new DocumentFragment();
				frag.createSpan({ text: `Skipping. Field ${fieldName} already exists in ${file.basename}.`, attr: { style: 'color: var(--text-error);' } });
				new Notice(frag);
				return;
			}

			if (this.settings.askBeforeOverwrite) {
				new OverwriteModal(this.app, file.basename, fieldName, fieldValue, async (action) => {
					if (action === 'cancel') return;
					if (action === 'proceed-dont-ask') {
						this.settings.askBeforeOverwrite = false;
						await this.saveSettings();
					}
					await this.doAddMetadata(file, fieldName, fieldValue);
				}).open();
				return;
			}
		}

		await this.doAddMetadata(file, fieldName, fieldValue);
	}

	async doAddMetadata(file: TFile, fieldName: string, fieldValue: string) {
		try {
			await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
				frontmatter[fieldName] = fieldValue;
			});
			new Notice(`Added ${fieldName}: ${fieldValue} to ${file.basename}`);
		} catch (e) {
			console.error("Error modifying frontmatter", e);
			new Notice("Failed to modify frontmatter");
		}
	}

	onunload() {
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<MyPluginSettings>);
		if (!this.settings.presets) {
			this.settings.presets = [];
		}
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

class OverwriteModal extends Modal {
	fileName: string;
	fieldName: string;
	fieldValue: string;
	onChoose: (action: 'proceed' | 'proceed-dont-ask' | 'cancel') => void;

	constructor(app: App, fileName: string, fieldName: string, fieldValue: string, onChoose: (action: 'proceed' | 'proceed-dont-ask' | 'cancel') => void) {
		super(app);
		this.fileName = fileName;
		this.fieldName = fieldName;
		this.fieldValue = fieldValue;
		this.onChoose = onChoose;
	}

	onOpen() {
		const {contentEl} = this;
		contentEl.empty();
		contentEl.createEl("h2", {text: "Overwrite Metadata?"});
		contentEl.createEl("p", {text: `The field "${this.fieldName}" already exists in ${this.fileName}. Do you want to overwrite it with "${this.fieldValue}"?`});

		new Setting(contentEl)
			.addButton(btn => btn
				.setButtonText("Proceed")
				.setCta()
				.onClick(() => {
					this.close();
					this.onChoose('proceed');
				}))
			.addButton(btn => btn
				.setButtonText("Proceed (Don't Ask again)")
				.onClick(() => {
					this.close();
					this.onChoose('proceed-dont-ask');
				}))
			.addButton(btn => btn
				.setButtonText("Cancel")
				.onClick(() => {
					this.close();
					this.onChoose('cancel');
				}));
	}

	onClose() {
		const {contentEl} = this;
		contentEl.empty();
	}
}

import {App, PluginSettingTab, Setting} from "obsidian";
import QuickAddMetadataPlugin from "./main";

export interface MetadataPreset {
	id: string;
	fieldName: string;
	fieldValue: string;
	commandName: string;
}

export interface MyPluginSettings {
	presets: MetadataPreset[];
	overwriteExisting: boolean;
	askBeforeOverwrite: boolean;
}

export const DEFAULT_SETTINGS: MyPluginSettings = {
	presets: [],
	overwriteExisting: false,
	askBeforeOverwrite: true
}

export class SampleSettingTab extends PluginSettingTab {
	plugin: QuickAddMetadataPlugin;

	constructor(app: App, plugin: QuickAddMetadataPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;
		containerEl.empty();
		
		containerEl.createEl('h2', {text: 'Quick Add Metadata Presets'});
		containerEl.createEl('p', {text: 'Note: You must reload the plugin (or restart Obsidian) for command name changes or new commands to appear in the Command Palette.'});

		new Setting(containerEl)
			.setName('Overwrite existing metadata')
			.setDesc('If enabled, applying a preset will overwrite the value of an existing field. If disabled, it will be skipped if the field already exists.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.overwriteExisting)
				.onChange(async (value) => {
					this.plugin.settings.overwriteExisting = value;
					await this.plugin.saveSettings();
					this.display(); // re-render to update dependent settings
				}));

		if (this.plugin.settings.overwriteExisting) {
			new Setting(containerEl)
				.setName('Ask before overwrite')
				.setDesc('If enabled, you will be prompted to confirm before overwriting an existing metadata field.')
				.addToggle(toggle => toggle
					.setValue(this.plugin.settings.askBeforeOverwrite)
					.onChange(async (value) => {
						this.plugin.settings.askBeforeOverwrite = value;
						await this.plugin.saveSettings();
					}));
		}

		this.plugin.settings.presets.forEach((preset, index) => {
			new Setting(containerEl)
				.setName(`Preset ${index + 1}`)
				.addText(text => text
					.setPlaceholder('Field Name')
					.setValue(preset.fieldName)
					.onChange(async (value) => {
						preset.fieldName = value;
						await this.plugin.saveSettings();
					}))
				.addText(text => text
					.setPlaceholder('Field Value')
					.setValue(preset.fieldValue)
					.onChange(async (value) => {
						preset.fieldValue = value;
						await this.plugin.saveSettings();
					}))
				.addText(text => text
					.setPlaceholder('Command Name')
					.setValue(preset.commandName)
					.onChange(async (value) => {
						preset.commandName = value;
						await this.plugin.saveSettings();
					}))
				.addButton(btn => btn
					.setButtonText('Delete')
					.setWarning()
					.onClick(async () => {
						this.plugin.settings.presets.splice(index, 1);
						await this.plugin.saveSettings();
						this.display();
					}));
		});

		new Setting(containerEl)
			.addButton(btn => btn
				.setButtonText('Add New Preset')
				.setCta()
				.onClick(async () => {
					this.plugin.settings.presets.push({
						id: Date.now().toString(),
						fieldName: '',
						fieldValue: '',
						commandName: ''
					});
					await this.plugin.saveSettings();
					this.display();
				}));
	}
}

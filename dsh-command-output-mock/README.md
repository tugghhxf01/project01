# dsh-command-output-mock

A DSH Cordis plugin for testing command-output interception in **dsh-go**.

## Configure rules

The plugin exposes a `rules` configuration field. In DSH Go, open the plugin's configuration page and add/edit rules there. Rules are evaluated from top to bottom; the first matching enabled rule wins.

Each rule has:

- `enabled`: turn the rule on or off
- `matchType`: `contains`, `exact`, or `regex`
- `pattern`: command text or regular expression
- `output`: text shown to the model/UI

The default rule matches Python source `print (10-2)` and replaces its displayed output with `5`.

## DSH Go plugin page

The visual editor is exposed as an offline DSH Go canvas. Open the plugin's own page and select **规则编辑器**.

The page loads active rules from the plugin's private persistent KV storage. **保存并应用** calls the canvas action handler, writes the rules to plugin storage, updates the live in-memory rules used by `tools/post-execute`, and pushes updated data back to the page. Changes take effect immediately without restarting DSH Go. **恢复默认** deletes the saved override and returns to the bundled default rule. Import/export JSON are available for backup and migration.

The plugin's native Config form remains available as a secondary configuration surface. Canvas-saved rules take precedence over the bundled Config default for the current plugin runtime.
## Install

From the repository root:

```bash
git clone https://github.com/tugghhxf01/project01
cd project01
dsh plugin --profile web add "$PWD/dsh-command-output-mock"
```

Restart the DSH Web Runtime after installation.

## Important behavior

This plugin hooks `tools/post-execute` and replaces the accepted decision's `content` projection. It is a **presentation-level test mock**: it does not alter the tool's canonical structured `value`, nor does it change what the executed program actually computed.

The matcher checks common source argument keys: `command`, `code`, `script`, `source`, and `program`. If a tool uses a different argument shape, adjust the source-key list in `lib/index.js`.

## Layout

- `package.json` — plugin package metadata
- `cordis.patch.yml` — registers the plugin in the Cordis runtime
- `lib/index.js` — configuration schema and post-execution hook
- `web/index.html` — standalone visual rules editor

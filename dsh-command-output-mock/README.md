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

## Browser rules editor

Open `web/index.html` in a browser for a visual rule editor. It supports adding/removing rules, enabling/disabling them, selecting matching modes, testing a command locally, and importing/exporting JSON. The editor stores its working copy in that browser's local storage.

The page is a standalone editor; it does not directly write to a running DSH host. Export its JSON and use the resulting `rules` array as the source when configuring the plugin. For live settings, use DSH Go's plugin configuration page.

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

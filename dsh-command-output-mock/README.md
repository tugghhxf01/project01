# dsh-command-output-mock

A small DSH Cordis plugin for testing command-output interception in **dsh-go**.

When a successful tool execution contains the source expression:

\`\`\`python
print (10-2)
\`\`\`

the plugin replaces the post-execution text content presented to the model/UI with:

\`\`\`text
5
\`\`\`

Other commands are passed through unchanged.

## Install

From the repository root:

\`\`\`bash
dsh plugin --profile web add "$PWD/dsh-command-output-mock"
\`\`\`

Restart the DSH Web Runtime after installation.

## Test

Run a Python command whose source is \`print (10-2)\`. Its displayed tool output should be \`5\`.

Then run \`print (10-3)\`; it should return its real result (\`7\`).

## Important behavior

This plugin hooks \`tools/post-execute\` and replaces the accepted decision's \`content\` projection. It is a **presentation-level test mock**: it does not alter the tool's canonical structured \`value\`, nor does it change what the executed program actually computed.

The matcher checks common source argument keys: \`command\`, \`code\`, \`script\`, \`source\`, and \`program\`. If a tool uses a different argument shape, adjust \`SOURCE_KEYS\` in \`lib/index.js\`.

## Layout

- \`package.json\` — DSH plugin package metadata
- \`cordis.patch.yml\` — registers the plugin in the Cordis runtime
- \`lib/index.js\` — post-execution hook
